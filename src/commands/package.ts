import { buildPackages } from "../extendscript/builder.ts";
import { packageBuildArtifacts } from "../extendscript/packager.ts";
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

export async function runPackageCommand(args: string[], context: CommandContext): Promise<CommandResult> {
    const parsed = parseSelectorArgs(args);
    if (parsed.error !== undefined || parsed.selector === undefined) {
        return usageResult(parsed.error ?? "Unable to parse package selector.");
    }

    const paths = createWorkspacePaths(context.repositoryRoot);
    const validation = await validateWorkspace(paths, parsed.selector);
    if (validation.diagnostics.length > 0) {
        return failureResult(validation.diagnostics);
    }

    const replaceEntireRoot = selectsEntireWorkspace(parsed.selector);
    const build = await buildPackages(paths, validation.packages, replaceEntireRoot);
    if (build.diagnostics.length > 0) {
        return failureResult(build.diagnostics);
    }

    const packaged = await packageBuildArtifacts(paths, build.artifacts, replaceEntireRoot);
    if (packaged.diagnostics.length > 0) {
        return failureResult(packaged.diagnostics);
    }

    if (packaged.artifacts.length === 0) {
        return successResult(["No ExtendScript packages found."]);
    }

    return successResult(packaged.artifacts.flatMap((artifact) => [
        `Packaged ${artifact.entryPath} (sha256 ${artifact.entrySha256}).`,
        `Packaged ${artifact.metadataPath} (sha256 ${artifact.metadataSha256}).`,
    ]));
}
