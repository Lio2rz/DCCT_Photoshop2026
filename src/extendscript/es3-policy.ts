import { parse, type Node } from "acorn";
import { errorDiagnostic, type Diagnostic } from "../utils/diagnostics.ts";

interface LocatedError {
    message?: string;
    loc?: {
        line: number;
        column: number;
    };
}

interface AstNode extends Node {
    [key: string]: unknown;
}

const FORBIDDEN_CALLS = new Map([
    ["require", "CommonJS and UXP require() are not available to an ExtendScript package."],
    ["fetch", "Browser fetch() is not available to an ExtendScript package."],
]);

const FORBIDDEN_CONSTRUCTORS = new Map([
    ["Promise", "Promise is outside the supported ES3 runtime policy."],
    ["XMLHttpRequest", "Browser XMLHttpRequest is not available to an ExtendScript package."],
    ["Buffer", "Node.js Buffer is not available to an ExtendScript package."],
]);

const FORBIDDEN_GLOBAL_OBJECTS = new Set([
    "document",
    "exports",
    "localStorage",
    "module",
    "navigator",
    "process",
    "uxp",
    "window",
]);

const INTERACTIVE_CALLS = new Set(["alert", "confirm", "prompt"]);

export function validateEs3Policy(code: string, sourcePath: string, interactive: boolean): Diagnostic[] {
    const parseableCode = code
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map((line) => /^\s*#/.test(line) ? "// ExtendScript directive" : line)
        .join("\n");

    let ast: Node;
    try {
        ast = parse(parseableCode, {
            allowHashBang: false,
            ecmaVersion: 3,
            locations: true,
            sourceType: "script",
        });
    } catch (error) {
        const located = error as LocatedError;
        return [errorDiagnostic(
            "ES3_SYNTAX",
            located.message ?? String(error),
            sourcePath,
            located.loc?.line,
            located.loc === undefined ? undefined : located.loc.column + 1,
        )];
    }

    const diagnostics: Diagnostic[] = [];
    walkAst(ast as AstNode, (node) => {
        if (node.type === "CallExpression") {
            const callee = getChildNode(node, "callee");
            const name = getIdentifierName(callee);
            const forbiddenMessage = name === undefined ? undefined : FORBIDDEN_CALLS.get(name);
            if (forbiddenMessage !== undefined) {
                diagnostics.push(nodeDiagnostic("ES3_RUNTIME_API", forbiddenMessage, sourcePath, node));
            }
            if (!interactive && name !== undefined && INTERACTIVE_CALLS.has(name)) {
                diagnostics.push(nodeDiagnostic(
                    "ES3_INTERACTION",
                    `${name}() requires package.metadata.json interactive to be true.`,
                    sourcePath,
                    node,
                ));
            }
        }

        if (node.type === "NewExpression") {
            const name = getIdentifierName(getChildNode(node, "callee"));
            const message = name === undefined ? undefined : FORBIDDEN_CONSTRUCTORS.get(name);
            if (message !== undefined) {
                diagnostics.push(nodeDiagnostic("ES3_RUNTIME_API", message, sourcePath, node));
            }
        }

        if (node.type === "MemberExpression") {
            const objectName = getIdentifierName(getChildNode(node, "object"));
            if (objectName !== undefined && FORBIDDEN_GLOBAL_OBJECTS.has(objectName)) {
                diagnostics.push(nodeDiagnostic(
                    "ES3_RUNTIME_API",
                    `${objectName} is outside the supported ExtendScript runtime policy.`,
                    sourcePath,
                    node,
                ));
            }
            if (objectName === "Promise") {
                diagnostics.push(nodeDiagnostic(
                    "ES3_RUNTIME_API",
                    "Promise is outside the supported ES3 runtime policy.",
                    sourcePath,
                    node,
                ));
            }
        }
    });

    return diagnostics;
}

function walkAst(node: AstNode, visit: (node: AstNode) => void): void {
    visit(node);
    for (const [key, value] of Object.entries(node)) {
        if (key === "loc" || key === "start" || key === "end") {
            continue;
        }
        if (Array.isArray(value)) {
            for (const item of value) {
                if (isAstNode(item)) {
                    walkAst(item, visit);
                }
            }
        } else if (isAstNode(value)) {
            walkAst(value, visit);
        }
    }
}

function isAstNode(value: unknown): value is AstNode {
    return typeof value === "object" && value !== null && "type" in value && typeof value.type === "string";
}

function getChildNode(node: AstNode, key: string): AstNode | undefined {
    const value = node[key];
    return isAstNode(value) ? value : undefined;
}

function getIdentifierName(node: AstNode | undefined): string | undefined {
    if (node?.type !== "Identifier") {
        return undefined;
    }
    return typeof node.name === "string" ? node.name : undefined;
}

function nodeDiagnostic(code: string, message: string, sourcePath: string, node: AstNode): Diagnostic {
    const location = node.loc?.start;
    return errorDiagnostic(
        code,
        message,
        sourcePath,
        location?.line,
        location === undefined ? undefined : location.column + 1,
    );
}
