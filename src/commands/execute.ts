import { realpath, stat } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
    executeExtendScriptFile,
    type ExtendScriptExecutionRequest,
    type ExtendScriptFileExecutor,
} from "../extendscript/executor.ts";
import { serializeMetadata } from "../extendscript/metadata.ts";
import { validateWorkspace, type ValidatedPackage } from "../extendscript/validator.ts";
import {
    normalizeCrLf,
    pathExists,
    readText,
} from "../utils/filesystem.ts";
import { fromPortablePath, normalizePackagePath, createWorkspacePaths } from "../utils/paths.ts";
import {
    errorDiagnostic,
    failureResult,
    successResult,
    usageResult,
    type CommandContext,
    type CommandResult,
} from "../utils/diagnostics.ts";
import type { PackageSelector } from "../extendscript/discovery.ts";

type ExecuteOptions =
    | { file: string }
    | { selector: PackageSelector };

interface ResolvedExecution {
    request: ExtendScriptExecutionRequest;
    filePath: string;
}

export async function runExecuteCommand(
    args: string[],
    context: CommandContext,
    executor: ExtendScriptFileExecutor = executeExtendScriptFile,
): Promise<CommandResult> {
    const options = parseExecuteOptions(args);
    if (typeof options === "string") {
        return usageResult(options);
    }

    const resolved = "file" in options
        ? await resolveDirectFile(options.file, context)
        : await resolveBuiltPackage(options.selector, context);
    if ("result" in resolved) {
        return resolved.result;
    }

    const execution = await executor(resolved.request);
    if (!execution.success) {
        return failureResult([errorDiagnostic(execution.code, execution.message, resolved.filePath)]);
    }

    return successResult([
        `Executed ExtendScript file: ${resolved.filePath}`,
        `Photoshop version: ${execution.hostVersion}`,
        `Result: ${execution.result}`,
    ]);
}

function parseExecuteOptions(args: string[]): ExecuteOptions | string {
    let values;
    try {
        ({ values } = parseArgs({
            args,
            allowPositionals: false,
            strict: true,
            options: {
                id: { type: "string" },
                path: { type: "string" },
                file: { type: "string" },
            },
        }));
    } catch (error) {
        return error instanceof Error ? error.message : String(error);
    }

    const selected = [values.id, values.path, values.file].filter((value) => value !== undefined);
    if (selected.length !== 1) {
        return "execute requires exactly one of --id, --path, or --file.";
    }

    if (values.file !== undefined) {
        return values.file === "" ? "--file must not be empty." : { file: values.file };
    }

    if (values.path !== undefined) {
        const normalizedPath = normalizePackagePath(values.path);
        return normalizedPath === undefined
            ? "--path must be <snake_case group>/<snake_case package>."
            : { selector: { path: normalizedPath } };
    }

    return values.id === "" ? "--id must not be empty." : { selector: { id: values.id ?? "" } };
}

async function resolveDirectFile(
    file: string,
    context: CommandContext,
): Promise<ResolvedExecution | { result: CommandResult }> {
    const candidate = resolve(context.repositoryRoot, file);
    if (extname(candidate).toLocaleLowerCase("en-US") !== ".jsx") {
        return {
            result: failureResult([errorDiagnostic(
                "EXECUTE_FILE_TYPE",
                "--file must reference an ExtendScript .jsx file.",
                candidate,
            )]),
        };
    }

    const filePath = await resolveRegularFile(candidate);
    if (filePath === undefined) {
        return {
            result: failureResult([errorDiagnostic(
                "EXECUTE_FILE_NOT_FOUND",
                "ExtendScript file does not exist or is not a regular file.",
                candidate,
            )]),
        };
    }

    return { filePath, request: { filePath } };
}

async function resolveBuiltPackage(
    selector: PackageSelector,
    context: CommandContext,
): Promise<ResolvedExecution | { result: CommandResult }> {
    const paths = createWorkspacePaths(context.repositoryRoot);
    const validation = await validateWorkspace(paths, selector);
    if (validation.diagnostics.length > 0) {
        return { result: failureResult(validation.diagnostics) };
    }

    const validatedPackage = validation.packages[0];
    if (validatedPackage === undefined) {
        return {
            result: failureResult([errorDiagnostic(
                "PACKAGE_NOT_FOUND",
                "No ExtendScript package matched the selector.",
            )]),
        };
    }

    const artifact = await resolveCurrentBuildArtifact(paths.buildRoot, validatedPackage);
    if ("result" in artifact) {
        return artifact;
    }

    const { minVersion, maxVersion } = validatedPackage.packageRecord.metadata.host;
    return {
        filePath: artifact.filePath,
        request: {
            filePath: artifact.filePath,
            minimumHostVersion: minVersion,
            ...(maxVersion === undefined ? {} : { maximumHostVersion: maxVersion }),
        },
    };
}

async function resolveCurrentBuildArtifact(
    buildRoot: string,
    validatedPackage: ValidatedPackage,
): Promise<{ filePath: string } | { result: CommandResult }> {
    const packageRoot = fromPortablePath(buildRoot, validatedPackage.packageRecord.relativeDirectory);
    const entryPath = fromPortablePath(packageRoot, validatedPackage.packageRecord.metadata.runtime.entry);
    const metadataPath = join(packageRoot, "package.metadata.json");
    const resolvedEntry = await resolveRegularFile(entryPath);
    const resolvedMetadata = await resolveRegularFile(metadataPath);
    if (resolvedEntry === undefined || resolvedMetadata === undefined) {
        return {
            result: failureResult([errorDiagnostic(
                "BUILD_NOT_FOUND",
                "Built ExtendScript artifact is missing. Run the build command before execute.",
                packageRoot,
            )]),
        };
    }

    let entryCode: string;
    let metadataCode: string;
    try {
        [entryCode, metadataCode] = await Promise.all([readText(resolvedEntry), readText(resolvedMetadata)]);
    } catch (error) {
        return {
            result: failureResult([errorDiagnostic(
                "BUILD_READ",
                error instanceof Error ? error.message : String(error),
                packageRoot,
            )]),
        };
    }

    const expectedEntry = normalizeCrLf(validatedPackage.bundledCode);
    const expectedMetadata = normalizeCrLf(serializeMetadata(validatedPackage.packageRecord.metadata));
    if (entryCode !== expectedEntry || metadataCode !== expectedMetadata) {
        return {
            result: failureResult([errorDiagnostic(
                "BUILD_OUTDATED",
                "Built ExtendScript artifact is older than its source or metadata. Run the build command again.",
                packageRoot,
            )]),
        };
    }

    return { filePath: resolvedEntry };
}

async function resolveRegularFile(path: string): Promise<string | undefined> {
    if (!await pathExists(path)) {
        return undefined;
    }

    try {
        const resolvedPath = await realpath(path);
        return (await stat(resolvedPath)).isFile() ? resolvedPath : undefined;
    } catch {
        return undefined;
    }
}
