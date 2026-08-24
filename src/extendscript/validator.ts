import { realpath, stat } from "node:fs/promises";
import { errorDiagnostic, type Diagnostic } from "../utils/diagnostics.ts";
import { pathExists } from "../utils/filesystem.ts";
import {
    fromPortablePath,
    isPathInside,
    normalizePackagePath,
    type WorkspacePaths,
} from "../utils/paths.ts";
import {
    discoverPackages,
    type ExtendScriptPackage,
    type PackageSelector,
} from "./discovery.ts";
import { validateEs3Policy } from "./es3-policy.ts";
import { resolveIncludes } from "./include-resolver.ts";
import { compareHostVersions, createMetadataValidator } from "./metadata.ts";
import type { ValidateFunction } from "ajv";
import { hasChecker } from "../rules/checkers.ts";
import { createJsonValidator, loadRuleManifest } from "../rules/manifest.ts";
import type { RuleManifest } from "../rules/types.ts";

export interface ValidatedPackage {
    packageRecord: ExtendScriptPackage;
    entryPath: string;
    bundledCode: string;
    sourceFiles: string[];
    ruleManifest?: RuleManifest;
    rulePath?: string;
}

export interface WorkspaceValidationResult {
    packages: ValidatedPackage[];
    diagnostics: Diagnostic[];
}

export async function validateWorkspace(
    paths: WorkspacePaths,
    selector: PackageSelector = {},
): Promise<WorkspaceValidationResult> {
    let metadataValidator;
    try {
        metadataValidator = await createMetadataValidator(paths.metadataSchema);
    } catch (error) {
        return {
            packages: [],
            diagnostics: [errorDiagnostic(
                "METADATA_SCHEMA_CONFIG",
                error instanceof Error ? error.message : String(error),
                paths.metadataSchema,
            )],
        };
    }

    const discovery = await discoverPackages(paths, metadataValidator, selector);
    const diagnostics = [...discovery.diagnostics];
    const packages: ValidatedPackage[] = [];
    let ruleValidator: ValidateFunction | undefined;
    if (discovery.packages.some((item) => item.rulePath !== undefined)) {
        try {
            ruleValidator = await createJsonValidator(paths.ruleManifestSchema);
        } catch (error) {
            return {
                packages: [],
                diagnostics: [errorDiagnostic(
                    "RULE_SCHEMA_CONFIG",
                    error instanceof Error ? error.message : String(error),
                    paths.ruleManifestSchema,
                )],
            };
        }
    }

    for (const packageRecord of discovery.packages) {
        const packageDiagnostics = await validatePackage(paths, packageRecord, ruleValidator);
        diagnostics.push(...packageDiagnostics.diagnostics);
        if (packageDiagnostics.validatedPackage !== undefined) {
            packages.push(packageDiagnostics.validatedPackage);
        }
    }

    const rulePackages = packages.filter((item) => item.ruleManifest !== undefined);
    const byRuleId = new Map<string, ValidatedPackage>();
    for (const item of rulePackages) {
        const ruleId = item.ruleManifest?.id ?? "";
        const previous = byRuleId.get(ruleId);
        if (previous === undefined) {
            byRuleId.set(ruleId, item);
        } else {
            diagnostics.push(errorDiagnostic(
                "DUPLICATE_RULE_ID",
                `${ruleId} is also declared by ${previous.packageRecord.relativeDirectory}.`,
                item.rulePath,
            ));
        }
    }

    return { packages, diagnostics };
}

async function validatePackage(
    paths: WorkspacePaths,
    packageRecord: ExtendScriptPackage,
    ruleValidator: ValidateFunction | undefined,
): Promise<{ validatedPackage?: ValidatedPackage; diagnostics: Diagnostic[] }> {
    const diagnostics: Diagnostic[] = [];
    let ruleManifest: RuleManifest | undefined;
    if (packageRecord.rulePath !== undefined) {
        if (packageRecord.metadata.category === undefined) {
            diagnostics.push(errorDiagnostic(
                "RULE_CATEGORY_METADATA",
                "Rule Packages must declare category in package.metadata.json.",
                packageRecord.metadataPath,
            ));
        }
        if (ruleValidator === undefined) {
            diagnostics.push(errorDiagnostic(
                "RULE_SCHEMA_CONFIG",
                "Rule validator is unavailable.",
                packageRecord.rulePath,
            ));
            return { diagnostics };
        }
        const loadedRule = await loadRuleManifest(packageRecord.rulePath, ruleValidator);
        diagnostics.push(...loadedRule.diagnostics);
        ruleManifest = loadedRule.manifest;
        if (ruleManifest !== undefined && ruleManifest.id !== packageRecord.metadata.id) {
            diagnostics.push(errorDiagnostic(
                "RULE_ID_MISMATCH",
                `Rule ID ${ruleManifest.id} must match Package ID ${packageRecord.metadata.id}.`,
                packageRecord.rulePath,
            ));
        }
        if (ruleManifest !== undefined && !hasChecker(ruleManifest.checker)) {
            diagnostics.push(errorDiagnostic(
                "CHECKER_NOT_FOUND",
                `No Checker Registry entry exists for ${ruleManifest.checker}.`,
                packageRecord.rulePath,
            ));
        }
    }
    const normalizedPackagePath = normalizePackagePath(packageRecord.relativeDirectory);
    if (normalizedPackagePath !== packageRecord.relativeDirectory) {
        diagnostics.push(errorDiagnostic(
            "PACKAGE_PATH",
            "ExtendScript packages must use extend-script/src/<snake_case group>/<snake_case package>.",
            packageRecord.directory,
        ));
    }

    const maximumVersion = packageRecord.metadata.host.maxVersion;
    if (maximumVersion !== undefined
        && compareHostVersions(packageRecord.metadata.host.minVersion, maximumVersion) > 0) {
        diagnostics.push(errorDiagnostic(
            "HOST_VERSION_RANGE",
            "host.minVersion must not be greater than host.maxVersion.",
            packageRecord.metadataPath,
        ));
    }

    const entryPath = fromPortablePath(packageRecord.directory, packageRecord.metadata.runtime.entry);
    if (!isPathInside(packageRecord.directory, entryPath)
        || !await pathExists(entryPath)
        || !(await stat(entryPath)).isFile()) {
        diagnostics.push(errorDiagnostic(
            "ENTRY_NOT_FOUND",
            `Runtime entry does not exist: ${packageRecord.metadata.runtime.entry}.`,
            packageRecord.metadataPath,
        ));
        return { diagnostics };
    }

    const resolvedPackageDirectory = await realpath(packageRecord.directory);
    const resolvedEntry = await realpath(entryPath);
    if (!isPathInside(resolvedPackageDirectory, resolvedEntry)) {
        diagnostics.push(errorDiagnostic(
            "ENTRY_OUTSIDE_PACKAGE",
            "Runtime entry resolves outside its package directory.",
            entryPath,
        ));
        return { diagnostics };
    }

    const resolution = await resolveIncludes(paths.sourceRoot, resolvedEntry);
    diagnostics.push(...resolution.diagnostics);
    if (resolution.diagnostics.length === 0) {
        diagnostics.push(...validateEs3Policy(
            resolution.code,
            entryPath,
            packageRecord.metadata.interactive ?? false,
        ));
    }

    if (diagnostics.length > 0) {
        return { diagnostics };
    }

    return {
        diagnostics: [],
        validatedPackage: {
            packageRecord,
            entryPath,
            bundledCode: resolution.code,
            sourceFiles: resolution.sourceFiles,
            ...(ruleManifest === undefined ? {} : {
                ruleManifest,
                rulePath: packageRecord.rulePath,
            }),
        },
    };
}
