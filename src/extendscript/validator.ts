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

export interface ValidatedPackage {
    packageRecord: ExtendScriptPackage;
    entryPath: string;
    bundledCode: string;
    sourceFiles: string[];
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

    for (const packageRecord of discovery.packages) {
        const packageDiagnostics = await validatePackage(paths, packageRecord);
        diagnostics.push(...packageDiagnostics.diagnostics);
        if (packageDiagnostics.validatedPackage !== undefined) {
            packages.push(packageDiagnostics.validatedPackage);
        }
    }

    return { packages, diagnostics };
}

async function validatePackage(
    paths: WorkspacePaths,
    packageRecord: ExtendScriptPackage,
): Promise<{ validatedPackage?: ValidatedPackage; diagnostics: Diagnostic[] }> {
    const diagnostics: Diagnostic[] = [];
    const normalizedPackagePath = normalizePackagePath(packageRecord.relativeDirectory);
    if (normalizedPackagePath !== packageRecord.relativeDirectory) {
        diagnostics.push(errorDiagnostic(
            "PACKAGE_PATH",
            "ExtendScript packages must use extend_script/src/<snake_case group>/<snake_case package>.",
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
        },
    };
}
