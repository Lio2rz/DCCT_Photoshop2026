import { dirname, extname, isAbsolute, resolve } from "node:path";
import { realpath, stat } from "node:fs/promises";
import { errorDiagnostic, type Diagnostic } from "../utils/diagnostics.ts";
import { normalizeCrLf, pathExists, readText } from "../utils/filesystem.ts";
import { isPathInside, toPortablePath } from "../utils/paths.ts";

export interface IncludeResolution {
    code: string;
    diagnostics: Diagnostic[];
    sourceFiles: string[];
}

interface ResolutionState {
    diagnostics: Diagnostic[];
    includePaths: string[];
    sourceFiles: Set<string>;
    sourceRoot: string;
}

const INCLUDE_PATTERN = /^\s*#include\s+(?:"([^"]+)"|'([^']+)'|([^\s/]+))\s*(?:\/\/.*)?$/;
const INCLUDE_PATH_PATTERN = /^\s*#includepath\s+(?:"([^"]*)"|'([^']*)')\s*(?:\/\/.*)?$/;

export async function resolveIncludes(sourceRoot: string, entryPath: string): Promise<IncludeResolution> {
    const state: ResolutionState = {
        diagnostics: [],
        includePaths: [],
        sourceFiles: new Set<string>(),
        sourceRoot: await realpath(sourceRoot),
    };
    const resolvedEntry = await realpath(entryPath);
    const code = await expandFile(resolvedEntry, [], state);

    return {
        code: normalizeCrLf(code),
        diagnostics: state.diagnostics,
        sourceFiles: [...state.sourceFiles].sort((left, right) => left.localeCompare(right, "en")),
    };
}

async function expandFile(path: string, stack: string[], state: ResolutionState): Promise<string> {
    const portablePath = toPortablePath(state.sourceRoot, path);
    const stackKey = path.toLocaleLowerCase("en-US");
    const cycleIndex = stack.indexOf(stackKey);
    if (cycleIndex !== -1) {
        const cycle = [...stack.slice(cycleIndex), stackKey]
            .map((entry) => toPortablePath(state.sourceRoot, entry))
            .join(" -> ");
        state.diagnostics.push(errorDiagnostic("INCLUDE_CYCLE", `Include cycle detected: ${cycle}.`, path));
        return "";
    }

    state.sourceFiles.add(portablePath);
    const nextStack = [...stack, stackKey];
    const lines = (await readText(path)).replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
    const output: string[] = [];
    let inBlockComment = false;

    for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index] ?? "";
        const lineNumber = index + 1;

        if (!inBlockComment && /^\s*#includepath\b/.test(line)) {
            const match = INCLUDE_PATH_PATTERN.exec(line);
            if (match === null) {
                state.diagnostics.push(errorDiagnostic(
                    "INCLUDE_PATH_DIRECTIVE",
                    "#includepath must contain one quoted, semicolon-separated path list.",
                    path,
                    lineNumber,
                ));
                continue;
            }

            const rawPaths = (match[1] ?? match[2] ?? "").split(";").filter((value) => value !== "");
            const resolvedPaths: string[] = [];
            for (const rawPath of rawPaths) {
                const includePath = await resolveSafePath(dirname(path), rawPath, state, path, lineNumber, true);
                if (includePath !== undefined) {
                    resolvedPaths.push(includePath);
                }
            }
            state.includePaths.splice(0, state.includePaths.length, ...resolvedPaths);
            output.push(`// dcctool-source-path ${rawPaths.join(";")}`);
            continue;
        }

        if (!inBlockComment && /^\s*#include\b/.test(line)) {
            const match = INCLUDE_PATTERN.exec(line);
            if (match === null) {
                state.diagnostics.push(errorDiagnostic(
                    "INCLUDE_DIRECTIVE",
                    "#include must contain one quoted or simple relative .jsxinc path.",
                    path,
                    lineNumber,
                ));
                continue;
            }

            const includeValue = match[1] ?? match[2] ?? match[3] ?? "";
            const includedPath = await findIncludedFile(path, includeValue, state, lineNumber);
            if (includedPath === undefined) {
                continue;
            }

            const includedPortablePath = toPortablePath(state.sourceRoot, includedPath);
            output.push(`// dcctool-source-begin ${includedPortablePath}`);
            output.push(await expandFile(includedPath, nextStack, state));
            output.push(`// dcctool-source-end ${includedPortablePath}`);
            continue;
        }

        output.push(line);
        inBlockComment = updateBlockCommentState(line, inBlockComment);
    }

    return output.join("\n");
}

async function findIncludedFile(
    includingFile: string,
    includeValue: string,
    state: ResolutionState,
    lineNumber: number,
): Promise<string | undefined> {
    if (extname(includeValue).toLocaleLowerCase("en-US") !== ".jsxinc") {
        state.diagnostics.push(errorDiagnostic(
            "INCLUDE_EXTENSION",
            "Only .jsxinc files may be included.",
            includingFile,
            lineNumber,
        ));
        return undefined;
    }

    if (isAbsolutePortable(includeValue)) {
        state.diagnostics.push(errorDiagnostic(
            "INCLUDE_ABSOLUTE",
            "Absolute include paths are not reproducible and are not allowed.",
            includingFile,
            lineNumber,
        ));
        return undefined;
    }

    const portableValue = includeValue.replaceAll("\\", "/");
    const literalCandidate = resolve(dirname(includingFile), portableValue);
    if (!isPathInside(state.sourceRoot, literalCandidate)) {
        state.diagnostics.push(errorDiagnostic(
            "INCLUDE_OUTSIDE_SOURCE",
            "#include may not leave extend_script/src.",
            includingFile,
            lineNumber,
        ));
        return undefined;
    }

    const candidates = [literalCandidate];
    candidates.push(...state.includePaths.map((includePath) => resolve(includePath, portableValue)));

    for (const candidate of candidates) {
        if (!isPathInside(state.sourceRoot, candidate) || !await pathExists(candidate)) {
            continue;
        }
        if (!(await stat(candidate)).isFile()) {
            continue;
        }
        const resolvedCandidate = await realpath(candidate);
        if (isPathInside(state.sourceRoot, resolvedCandidate)) {
            return resolvedCandidate;
        }
    }

    state.diagnostics.push(errorDiagnostic(
        "INCLUDE_NOT_FOUND",
        `Unable to resolve ${includeValue} from the source tree.`,
        includingFile,
        lineNumber,
    ));
    return undefined;
}

async function resolveSafePath(
    baseDirectory: string,
    value: string,
    state: ResolutionState,
    directiveFile: string,
    lineNumber: number,
    requireDirectory: boolean,
): Promise<string | undefined> {
    if (isAbsolutePortable(value)) {
        state.diagnostics.push(errorDiagnostic(
            "INCLUDE_PATH_ABSOLUTE",
            "Absolute #includepath entries are not allowed.",
            directiveFile,
            lineNumber,
        ));
        return undefined;
    }

    const candidate = resolve(baseDirectory, value.replaceAll("\\", "/"));
    if (!isPathInside(state.sourceRoot, candidate)) {
        state.diagnostics.push(errorDiagnostic(
            "INCLUDE_PATH_OUTSIDE_SOURCE",
            "#includepath may not leave extend_script/src.",
            directiveFile,
            lineNumber,
        ));
        return undefined;
    }

    if (requireDirectory && (!await pathExists(candidate) || !(await stat(candidate)).isDirectory())) {
        state.diagnostics.push(errorDiagnostic(
            "INCLUDE_PATH_NOT_FOUND",
            `Include directory does not exist: ${value}.`,
            directiveFile,
            lineNumber,
        ));
        return undefined;
    }

    const resolvedCandidate = await realpath(candidate);
    if (!isPathInside(state.sourceRoot, resolvedCandidate)) {
        state.diagnostics.push(errorDiagnostic(
            "INCLUDE_PATH_OUTSIDE_SOURCE",
            "Resolved #includepath may not leave extend_script/src.",
            directiveFile,
            lineNumber,
        ));
        return undefined;
    }

    return resolvedCandidate;
}

function isAbsolutePortable(value: string): boolean {
    return isAbsolute(value) || /^[A-Za-z]:[\\/]/.test(value) || value.startsWith("/") || value.startsWith("\\");
}

function updateBlockCommentState(line: string, initialState: boolean): boolean {
    let inBlockComment = initialState;
    let quote: "'" | "\"" | undefined;
    let escaped = false;

    for (let index = 0; index < line.length; index += 1) {
        const character = line[index];
        const next = line[index + 1];

        if (inBlockComment) {
            if (character === "*" && next === "/") {
                inBlockComment = false;
                index += 1;
            }
            continue;
        }

        if (quote !== undefined) {
            if (escaped) {
                escaped = false;
            } else if (character === "\\") {
                escaped = true;
            } else if (character === quote) {
                quote = undefined;
            }
            continue;
        }

        if (character === "'" || character === "\"") {
            quote = character;
        } else if (character === "/" && next === "/") {
            break;
        } else if (character === "/" && next === "*") {
            inBlockComment = true;
            index += 1;
        }
    }

    return inBlockComment;
}
