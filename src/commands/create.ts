import { parseArgs } from "node:util";
import { scaffoldPackage, type ScaffoldOptions } from "../extendscript/scaffold.ts";
import {
    failureResult,
    successResult,
    usageResult,
    type CommandContext,
    type CommandResult,
} from "../utils/diagnostics.ts";
import { createWorkspacePaths } from "../utils/paths.ts";

export async function runCreateCommand(args: string[], context: CommandContext): Promise<CommandResult> {
    const parsed = parseCreateOptions(args);
    if (typeof parsed === "string") {
        return usageResult(parsed);
    }

    try {
        const result = await scaffoldPackage(createWorkspacePaths(context.repositoryRoot), parsed);
        if (result.diagnostics.length > 0 || result.directory === undefined) {
            return failureResult(result.diagnostics);
        }
        return successResult([`Created ExtendScript package: ${result.directory}`]);
    } catch (error) {
        return failureResult([{
            code: "CREATE_FAILED",
            message: error instanceof Error ? error.message : String(error),
            severity: "error",
        }]);
    }
}

function parseCreateOptions(args: string[]): ScaffoldOptions | string {
    let parsed;
    try {
        parsed = parseArgs({
            args,
            allowPositionals: true,
            strict: true,
            options: {
                id: { type: "string" },
                entry: { type: "string" },
                version: { type: "string" },
                "min-host": { type: "string" },
                "max-host": { type: "string" },
                "display-name": { type: "string" },
                description: { type: "string" },
                interactive: { type: "boolean", default: false },
            },
        });
    } catch (error) {
        return error instanceof Error ? error.message : String(error);
    }

    if (parsed.positionals.length !== 1) {
        return "create requires exactly one <group>/<package> path.";
    }

    const required = ["id", "entry", "version", "min-host", "display-name"] as const;
    const missing = required.filter((name) => parsed.values[name] === undefined || parsed.values[name] === "");
    if (missing.length > 0) {
        return `Missing required options: ${missing.map((name) => `--${name}`).join(", ")}.`;
    }

    return {
        packagePath: parsed.positionals[0] ?? "",
        id: parsed.values.id ?? "",
        entry: parsed.values.entry ?? "",
        version: parsed.values.version ?? "",
        minimumHostVersion: parsed.values["min-host"] ?? "",
        ...(parsed.values["max-host"] === undefined ? {} : { maximumHostVersion: parsed.values["max-host"] }),
        displayName: parsed.values["display-name"] ?? "",
        ...(parsed.values.description === undefined ? {} : { description: parsed.values.description }),
        interactive: parsed.values.interactive ?? false,
    };
}
