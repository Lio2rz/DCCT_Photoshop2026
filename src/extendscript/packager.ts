import { join } from "node:path";
import { errorDiagnostic, type Diagnostic } from "../utils/diagnostics.ts";
import {
    normalizeCrLf,
    readText,
    replaceDirectoryAtomically,
    sha256,
    writeText,
} from "../utils/filesystem.ts";
import { fromPortablePath, type WorkspacePaths } from "../utils/paths.ts";
import type { BuildArtifact } from "./builder.ts";
import { serializeMetadata } from "./metadata.ts";

export interface PackageArtifact {
    entryPath: string;
    entrySha256: string;
    metadataPath: string;
    metadataSha256: string;
}

export interface PackageResult {
    artifacts: PackageArtifact[];
    diagnostics: Diagnostic[];
}

interface PreparedPackage {
    artifact: BuildArtifact;
    entryCode: string;
    metadataCode: string;
    entryPath: string;
    metadataPath: string;
}

export async function packageBuildArtifacts(
    paths: WorkspacePaths,
    buildArtifacts: BuildArtifact[],
    replaceEntireRoot: boolean,
): Promise<PackageResult> {
    let prepared: PreparedPackage[];
    try {
        prepared = await Promise.all(buildArtifacts.map(async (artifact) => {
            const entryCode = await readText(artifact.outputPath);
            const metadataCode = serializeMetadata(artifact.packageRecord.metadata);
            const distributionPackage = fromPortablePath(
                paths.distributionRoot,
                artifact.packageRecord.relativeDirectory,
            );
            return {
                artifact,
                entryCode,
                metadataCode,
                entryPath: join(
                    distributionPackage,
                    ...artifact.packageRecord.metadata.runtime.entry.split("/"),
                ),
                metadataPath: join(distributionPackage, "package.metadata.json"),
            };
        }));
    } catch (error) {
        return {
            artifacts: [],
            diagnostics: [errorDiagnostic(
                "PACKAGE_READ",
                error instanceof Error ? error.message : String(error),
                paths.buildRoot,
            )],
        };
    }

    try {
        if (replaceEntireRoot) {
            await replaceDirectoryAtomically(paths.distributionRoot, async (temporaryRoot) => {
                for (const item of prepared) {
                    await writePackagedItem(temporaryRoot, item);
                }
            });
        } else {
            for (const item of prepared) {
                const target = fromPortablePath(paths.distributionRoot, item.artifact.packageRecord.relativeDirectory);
                await replaceDirectoryAtomically(target, async (temporaryDirectory) => {
                    await writeText(
                        fromPortablePath(temporaryDirectory, item.artifact.packageRecord.metadata.runtime.entry),
                        item.entryCode,
                    );
                    await writeText(join(temporaryDirectory, "package.metadata.json"), item.metadataCode);
                });
            }
        }
    } catch (error) {
        return {
            artifacts: [],
            diagnostics: [errorDiagnostic(
                "PACKAGE_WRITE",
                error instanceof Error ? error.message : String(error),
                paths.distributionRoot,
            )],
        };
    }

    return {
        artifacts: prepared.map((item) => ({
            entryPath: item.entryPath,
            entrySha256: sha256(normalizeCrLf(item.entryCode)),
            metadataPath: item.metadataPath,
            metadataSha256: sha256(normalizeCrLf(item.metadataCode)),
        })),
        diagnostics: [],
    };
}

async function writePackagedItem(
    temporaryRoot: string,
    item: PreparedPackage,
): Promise<void> {
    const packageRoot = fromPortablePath(temporaryRoot, item.artifact.packageRecord.relativeDirectory);
    await writeText(
        fromPortablePath(packageRoot, item.artifact.packageRecord.metadata.runtime.entry),
        item.entryCode,
    );
    await writeText(join(packageRoot, "package.metadata.json"), item.metadataCode);
}
