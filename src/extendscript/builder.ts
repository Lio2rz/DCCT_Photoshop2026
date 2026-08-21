import { join } from "node:path";
import { errorDiagnostic, type Diagnostic } from "../utils/diagnostics.ts";
import { normalizeCrLf, replaceDirectoryAtomically, sha256, writeText } from "../utils/filesystem.ts";
import { fromPortablePath, type WorkspacePaths } from "../utils/paths.ts";
import { serializeMetadata } from "./metadata.ts";
import type { ValidatedPackage } from "./validator.ts";

export interface BuildArtifact {
    packageRecord: ValidatedPackage["packageRecord"];
    entryPath: string;
    entrySha256: string;
    metadataPath: string;
    metadataSha256: string;
}

export interface BuildResult {
    artifacts: BuildArtifact[];
    diagnostics: Diagnostic[];
}

interface PreparedBuild {
    packageRecord: ValidatedPackage["packageRecord"];
    entryCode: string;
    entryPath: string;
    metadataCode: string;
    metadataPath: string;
}

export async function buildPackages(
    paths: WorkspacePaths,
    packages: ValidatedPackage[],
    replaceEntireRoot: boolean,
): Promise<BuildResult> {
    const prepared = packages.map((validatedPackage): PreparedBuild => {
        const packageRoot = fromPortablePath(paths.buildRoot, validatedPackage.packageRecord.relativeDirectory);
        return {
            packageRecord: validatedPackage.packageRecord,
            entryCode: validatedPackage.bundledCode,
            entryPath: fromPortablePath(packageRoot, validatedPackage.packageRecord.metadata.runtime.entry),
            metadataCode: serializeMetadata(validatedPackage.packageRecord.metadata),
            metadataPath: join(packageRoot, "package.metadata.json"),
        };
    });

    try {
        if (replaceEntireRoot) {
            await replaceDirectoryAtomically(paths.buildRoot, async (temporaryRoot) => {
                for (const item of prepared) {
                    const packageRoot = fromPortablePath(temporaryRoot, item.packageRecord.relativeDirectory);
                    await writeBuiltPackage(packageRoot, item);
                }
            });
        } else {
            for (const item of prepared) {
                const target = fromPortablePath(paths.buildRoot, item.packageRecord.relativeDirectory);
                await replaceDirectoryAtomically(target, async (temporaryDirectory) => {
                    await writeBuiltPackage(temporaryDirectory, item);
                });
            }
        }
    } catch (error) {
        return {
            artifacts: [],
            diagnostics: [errorDiagnostic(
                "BUILD_WRITE",
                error instanceof Error ? error.message : String(error),
                paths.buildRoot,
            )],
        };
    }

    return {
        artifacts: prepared.map((item) => ({
            packageRecord: item.packageRecord,
            entryPath: item.entryPath,
            entrySha256: sha256(normalizeCrLf(item.entryCode)),
            metadataPath: item.metadataPath,
            metadataSha256: sha256(normalizeCrLf(item.metadataCode)),
        })),
        diagnostics: [],
    };
}

async function writeBuiltPackage(packageRoot: string, item: PreparedBuild): Promise<void> {
    await writeText(fromPortablePath(packageRoot, item.packageRecord.metadata.runtime.entry), item.entryCode);
    await writeText(join(packageRoot, "package.metadata.json"), item.metadataCode);
}
