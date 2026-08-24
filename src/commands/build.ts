import { buildPackages } from "../extendscript/builder.ts";
import { validateWorkspace } from "../extendscript/validator.ts";
import {
    failureResult,
    successResult,
    usageResult,
    type CommandContext,
    type CommandResult,
} from "../utils/diagnostics.ts";
import { createWorkspacePaths } from "../utils/paths.ts";
import { parseSelectorArgs, selectsEntireWorkspace } from "./options.ts";

export async function runBuildCommand(args: string[], context: CommandContext): Promise<CommandResult> {
    const parsed = parseSelectorArgs(args);
    if (parsed.error !== undefined || parsed.selector === undefined) {
        return usageResult(parsed.error ?? "Unable to parse package selector.");
    }

    const paths = createWorkspacePaths(context.repositoryRoot);
    const validation = await validateWorkspace(paths, parsed.selector);
    if (validation.diagnostics.length > 0) {
        return failureResult(validation.diagnostics);
    }

    const build = await buildPackages(paths, validation.packages, selectsEntireWorkspace(parsed.selector));
    if (build.diagnostics.length > 0) {
        return failureResult(build.diagnostics);
    }

    if (build.artifacts.length === 0) {
        return successResult(["No ExtendScript packages found."]);
    }

    return successResult(build.artifacts.flatMap((artifact) => [
        `Built ${artifact.entryPath} (sha256 ${artifact.entrySha256}).`,
        `Built ${artifact.metadataPath} (sha256 ${artifact.metadataSha256}).`,
        ...(artifact.rulePath === undefined || artifact.ruleSha256 === undefined ? [] : [
            `Built ${artifact.rulePath} (sha256 ${artifact.ruleSha256}).`,
        ]),
    ]));
}
