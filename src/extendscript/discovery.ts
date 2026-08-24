import { readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { ValidateFunction } from "ajv";
import { errorDiagnostic, type Diagnostic } from "../utils/diagnostics.ts";
import { pathExists } from "../utils/filesystem.ts";
import { toPortablePath, type WorkspacePaths } from "../utils/paths.ts";
import { loadMetadata, type ExtendScriptMetadata } from "./metadata.ts";

export interface PackageSelector {
    id?: string;
    path?: string;
}

export interface ExtendScriptPackage {
    directory: string;
    metadataPath: string;
    rulePath?: string;
    relativeDirectory: string;
    metadata: ExtendScriptMetadata;
}

export interface DiscoveryResult {
    packages: ExtendScriptPackage[];
    diagnostics: Diagnostic[];
}

export async function discoverPackages(
    paths: WorkspacePaths,
    metadataValidator: ValidateFunction,
    selector: PackageSelector = {},
): Promise<DiscoveryResult> {
    if (!await pathExists(paths.sourceRoot)) {
        if (selector.id !== undefined || selector.path !== undefined) {
            return {
                packages: [],
                diagnostics: [errorDiagnostic("PACKAGE_NOT_FOUND", "The ExtendScript source root does not exist.")],
            };
        }
        return { packages: [], diagnostics: [] };
    }

    const metadataPaths = await findMetadataFiles(paths.sourceRoot);
    const packages: ExtendScriptPackage[] = [];
    const diagnostics: Diagnostic[] = [];

    for (const metadataPath of metadataPaths) {
        const loaded = await loadMetadata(metadataPath, metadataValidator);
        diagnostics.push(...loaded.diagnostics);
        if (loaded.metadata !== undefined) {
            const directory = dirname(metadataPath);
            const rulePath = join(directory, "rule.json");
            packages.push({
                directory,
                metadataPath,
                ...(await pathExists(rulePath) ? { rulePath } : {}),
                relativeDirectory: toPortablePath(paths.sourceRoot, directory),
                metadata: loaded.metadata,
            });
        }
    }

    packages.sort((left, right) => left.relativeDirectory.localeCompare(right.relativeDirectory, "en"));
    diagnostics.push(...findDuplicateImplementations(packages));

    const selected = packages.filter((packageRecord) => {
        if (selector.id !== undefined) {
            return packageRecord.metadata.id === selector.id;
        }
        if (selector.path !== undefined) {
            return packageRecord.relativeDirectory === selector.path;
        }
        return true;
    });

    if ((selector.id !== undefined || selector.path !== undefined) && selected.length === 0) {
        diagnostics.push(errorDiagnostic(
            "PACKAGE_NOT_FOUND",
            `No ExtendScript package matched ${selector.id ?? selector.path}.`,
        ));
    }

    return { packages: selected, diagnostics };
}

async function findMetadataFiles(directory: string): Promise<string[]> {
    const results: string[] = [];
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name, "en"));

    for (const entry of entries) {
        if (entry.isDirectory() && entry.name !== "_shared") {
            results.push(...await findMetadataFiles(join(directory, entry.name)));
        } else if (entry.isFile() && entry.name === "package.metadata.json") {
            results.push(join(directory, entry.name));
        }
    }

    return results;
}

function findDuplicateImplementations(packages: ExtendScriptPackage[]): Diagnostic[] {
    const byIdentity = new Map<string, ExtendScriptPackage>();
    const diagnostics: Diagnostic[] = [];

    for (const packageRecord of packages) {
        const identity = `${packageRecord.metadata.id}:${packageRecord.metadata.runtime.type}`;
        const previous = byIdentity.get(identity);
        if (previous === undefined) {
            byIdentity.set(identity, packageRecord);
            continue;
        }

        diagnostics.push(errorDiagnostic(
            "DUPLICATE_IMPLEMENTATION",
            `${identity} is also declared by ${previous.relativeDirectory}.`,
            packageRecord.metadataPath,
        ));
    }

    return diagnostics;
}
