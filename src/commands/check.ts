import { resolve } from "node:path";
import { parseArgs } from "node:util";
import type { ExtendScriptFileExecutor } from "../extendscript/executor.ts";
import { executeExtendScriptFile } from "../extendscript/executor.ts";
import { serializeMetadata } from "../extendscript/metadata.ts";
import { validateWorkspace, type ValidatedPackage } from "../extendscript/validator.ts";
import {
    createCapabilityUnavailableResult,
    createCollectorErrorResult,
    createIncompatibleResult,
    evaluateRule,
    resolveRuleParameters,
} from "../rules/checkers.ts";
import {
    createJsonValidator,
    loadRuleCheckRequest,
    serializeRuleManifest,
} from "../rules/manifest.ts";
import type {
    RuleCheckBatchResult,
    RuleCheckRequest,
    RuleCollectorResult,
    RuleEvidence,
    RuleHostServices,
    RuleResult,
    RuleStatus,
} from "../rules/types.ts";
import {
    errorDiagnostic,
    failureResult,
    successResult,
    usageResult,
    type CommandContext,
    type CommandResult,
} from "../utils/diagnostics.ts";
import { normalizeCrLf, pathExists, readText } from "../utils/filesystem.ts";
import { createWorkspacePaths, fromPortablePath, normalizePackagePath } from "../utils/paths.ts";
import type { PackageSelector } from "../extendscript/discovery.ts";

interface CheckOptions {
    selector: PackageSelector;
    requestPath?: string;
    json: boolean;
}

export async function runCheckCommand(
    args: string[],
    context: CommandContext,
    executor: ExtendScriptFileExecutor = executeExtendScriptFile,
    hostServices: RuleHostServices = {},
): Promise<CommandResult> {
    const options = parseCheckOptions(args);
    if (typeof options === "string") {
        return usageResult(options);
    }

    const paths = createWorkspacePaths(context.repositoryRoot);
    const validation = await validateWorkspace(paths, options.selector);
    if (validation.diagnostics.length > 0) {
        return failureResult(validation.diagnostics);
    }

    const selected = validation.packages.filter((item) => (
        item.ruleManifest !== undefined
        && (options.selector.id !== undefined || options.selector.path !== undefined
            || item.packageRecord.relativeDirectory.split("/")[0] !== "example")
    ));
    if ((options.selector.id !== undefined || options.selector.path !== undefined) && selected.length === 0) {
        return failureResult([errorDiagnostic(
            "RULE_NOT_FOUND",
            "The selected ExtendScript package does not contain rule.json.",
        )]);
    }

    const request = await loadRequest(options.requestPath, context.repositoryRoot, paths.checkRequestSchema);
    if ("result" in request) {
        return request.result;
    }

    for (const item of selected) {
        const current = await verifyCurrentBuild(paths.buildRoot, item);
        if (current !== undefined) {
            return failureResult([current]);
        }
    }

    const results: RuleResult[] = [];
    for (const item of selected) {
        const manifest = item.ruleManifest;
        if (manifest === undefined) {
            continue;
        }
        const overrides = request.request.parameters?.[manifest.id] ?? {};
        const resolved = resolveRuleParameters(manifest, overrides);
        if (resolved.error !== undefined) {
            results.push(await evaluateRule({
                manifest,
                collector: { actual: null, evidence: [] },
                parameterOverrides: overrides,
                hostServices,
            }));
            continue;
        }
        const unavailable = createCapabilityUnavailableResult(manifest, hostServices);
        if (unavailable !== undefined) {
            results.push(unavailable);
            continue;
        }
        const execution = await executor({
            filePath: builtEntryPath(paths.buildRoot, item),
            minimumHostVersion: item.packageRecord.metadata.host.minVersion,
            ...(item.packageRecord.metadata.host.maxVersion === undefined ? {} : {
                maximumHostVersion: item.packageRecord.metadata.host.maxVersion,
            }),
            arguments: resolved.parameters,
        });
        if (!execution.success) {
            results.push(createCollectorErrorResult(manifest, execution.message));
            continue;
        }
        const incompatible = createIncompatibleResult(manifest, execution.hostVersion);
        if (incompatible !== undefined) {
            results.push(incompatible);
            continue;
        }
        const collector = parseCollectorResult(execution.result);
        if (collector === undefined) {
            results.push(createCollectorErrorResult(
                manifest,
                "Collector returned an invalid actual/evidence payload.",
            ));
            continue;
        }
        results.push(await evaluateRule({ manifest, collector, parameterOverrides: overrides, hostServices }));
    }

    const batch = createBatchResult(results);
    const messages = options.json ? [JSON.stringify(batch)] : formatBatchResult(batch);
    return batch.summary.fail > 0 || batch.summary.error > 0
        ? failureResult([], messages)
        : successResult(messages);
}

function parseCheckOptions(args: string[]): CheckOptions | string {
    let values;
    try {
        ({ values } = parseArgs({
            args,
            allowPositionals: false,
            strict: true,
            options: {
                id: { type: "string" },
                path: { type: "string" },
                request: { type: "string" },
                json: { type: "boolean", default: false },
            },
        }));
    } catch (error) {
        return error instanceof Error ? error.message : String(error);
    }
    if (values.id !== undefined && values.path !== undefined) {
        return "check accepts at most one of --id or --path.";
    }
    if (values.path !== undefined) {
        const path = normalizePackagePath(values.path);
        if (path === undefined) {
            return "--path must be <snake_case group>/<snake_case package>.";
        }
        return {
            selector: { path },
            ...(values.request === undefined ? {} : { requestPath: values.request }),
            json: values.json ?? false,
        };
    }
    return {
        selector: values.id === undefined ? {} : { id: values.id },
        ...(values.request === undefined ? {} : { requestPath: values.request }),
        json: values.json ?? false,
    };
}

async function loadRequest(
    requestPath: string | undefined,
    repositoryRoot: string,
    schemaPath: string,
): Promise<{ request: RuleCheckRequest } | { result: CommandResult }> {
    if (requestPath === undefined) {
        return { request: { schemaVersion: 1 } };
    }
    const absolutePath = resolve(repositoryRoot, requestPath);
    try {
        const validator = await createJsonValidator(schemaPath);
        const loaded = await loadRuleCheckRequest(absolutePath, validator);
        return loaded.request === undefined
            ? { result: failureResult(loaded.diagnostics) }
            : { request: loaded.request };
    } catch (error) {
        return { result: failureResult([errorDiagnostic(
            "CHECK_REQUEST_SCHEMA_CONFIG",
            error instanceof Error ? error.message : String(error),
            absolutePath,
        )]) };
    }
}

async function verifyCurrentBuild(
    buildRoot: string,
    item: ValidatedPackage,
): Promise<ReturnType<typeof errorDiagnostic> | undefined> {
    const packageRoot = fromPortablePath(buildRoot, item.packageRecord.relativeDirectory);
    const entryPath = builtEntryPath(buildRoot, item);
    const metadataPath = fromPortablePath(packageRoot, "package.metadata.json");
    const rulePath = fromPortablePath(packageRoot, "rule.json");
    if (!await pathExists(entryPath) || !await pathExists(metadataPath) || !await pathExists(rulePath)) {
        return errorDiagnostic(
            "BUILD_NOT_FOUND",
            "Built rule artifact is missing. Run the build command first.",
            packageRoot,
        );
    }
    try {
        const [entryCode, metadataCode, ruleCode] = await Promise.all([
            readText(entryPath),
            readText(metadataPath),
            readText(rulePath),
        ]);
        if (entryCode !== normalizeCrLf(item.bundledCode)
            || metadataCode !== normalizeCrLf(serializeMetadata(item.packageRecord.metadata))
            || ruleCode !== normalizeCrLf(serializeRuleManifest(item.ruleManifest!))) {
            return errorDiagnostic(
                "BUILD_OUTDATED",
                "Built rule artifact is older than its source, metadata, or manifest. Run the build command again.",
                packageRoot,
            );
        }
    } catch (error) {
        return errorDiagnostic(
            "BUILD_READ",
            error instanceof Error ? error.message : String(error),
            packageRoot,
        );
    }
    return undefined;
}

function builtEntryPath(buildRoot: string, item: ValidatedPackage): string {
    const packageRoot = fromPortablePath(buildRoot, item.packageRecord.relativeDirectory);
    return fromPortablePath(packageRoot, item.packageRecord.metadata.runtime.entry);
}

function parseCollectorResult(value: string): RuleCollectorResult | undefined {
    try {
        const parsed: unknown = JSON.parse(value);
        return typeof parsed === "object" && parsed !== null
            && "actual" in parsed && "evidence" in parsed && Array.isArray(parsed.evidence)
            && parsed.evidence.every(isRuleEvidence)
            ? parsed as RuleCollectorResult
            : undefined;
    } catch {
        return undefined;
    }
}

function isRuleEvidence(value: unknown): value is RuleEvidence {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return false;
    }
    const evidence = value as Record<string, unknown>;
    return (evidence.kind === "fact" || evidence.kind === "lexicon")
        && typeof evidence.source === "string" && evidence.source.length > 0
        && (evidence.unit === undefined || typeof evidence.unit === "string")
        && (evidence.details === undefined
            || typeof evidence.details === "object" && evidence.details !== null && !Array.isArray(evidence.details));
}

function createBatchResult(results: RuleResult[]): RuleCheckBatchResult {
    const summary: Record<RuleStatus, number> = { pass: 0, fail: 0, skip: 0, error: 0 };
    for (const item of results) {
        summary[item.status] += 1;
    }
    return { schemaVersion: 1, results, summary };
}

function formatBatchResult(batch: RuleCheckBatchResult): string[] {
    return [
        ...batch.results.map((item) => (
            `[${item.status.toLocaleUpperCase("en-US")}] ${item.ruleId}: ${item.res_des}`
        )),
        `Summary: pass=${batch.summary.pass}, fail=${batch.summary.fail}, `
            + `skip=${batch.summary.skip}, error=${batch.summary.error}`,
    ];
}
