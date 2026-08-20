import { validateWorkspace } from "../extendscript/validator.ts";
import {
    failureResult,
    successResult,
    usageResult,
    type CommandContext,
    type CommandResult,
} from "../utils/diagnostics.ts";
import { createWorkspacePaths } from "../utils/paths.ts";
import { parseSelectorArgs } from "./options.ts";

export async function runValidateCommand(args: string[], context: CommandContext): Promise<CommandResult> {
    const parsed = parseSelectorArgs(args);
    if (parsed.error !== undefined || parsed.selector === undefined) {
        return usageResult(parsed.error ?? "Unable to parse package selector.");
    }

    const result = await validateWorkspace(createWorkspacePaths(context.repositoryRoot), parsed.selector);
    if (result.diagnostics.length > 0) {
        return failureResult(result.diagnostics);
    }

    if (result.packages.length === 0) {
        return successResult(["No ExtendScript packages found."]);
    }

    return successResult(result.packages.map((item) => (
        `Validated ${item.packageRecord.metadata.id} (${item.packageRecord.relativeDirectory}).`
    )));
}
