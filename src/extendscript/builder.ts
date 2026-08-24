import { join } from "node:path";
import { errorDiagnostic, type Diagnostic } from "../utils/diagnostics.ts";
import { normalizeCrLf, replaceDirectoryAtomically, sha256, writeText } from "../utils/filesystem.ts";
import { fromPortablePath, type WorkspacePaths } from "../utils/paths.ts";
import { serializeMetadata } from "./metadata.ts";
import { serializeRuleManifest } from "../rules/manifest.ts";
import type { ValidatedPackage } from "./validator.ts";

export interface BuildArtifact {
    packageRecord: ValidatedPackage["packageRecord"];
    entryPath: string;
    entrySha256: string;
    metadataPath: string;
    metadataSha256: string;
    rulePath?: string;
    ruleSha256?: string;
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
    ruleCode?: string;
    rulePath?: string;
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
            ...(validatedPackage.ruleManifest === undefined ? {} : {
                ruleCode: serializeRuleManifest(validatedPackage.ruleManifest),
                rulePath: join(packageRoot, "rule.json"),
            }),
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
            ...(item.ruleCode === undefined || item.rulePath === undefined ? {} : {
                rulePath: item.rulePath,
                ruleSha256: sha256(normalizeCrLf(item.ruleCode)),
            }),
        })),
        diagnostics: [],
    };
}

async function writeBuiltPackage(packageRoot: string, item: PreparedBuild): Promise<void> {
    await writeText(fromPortablePath(packageRoot, item.packageRecord.metadata.runtime.entry), item.entryCode);
    await writeText(join(packageRoot, "package.metadata.json"), item.metadataCode);
    if (item.ruleCode !== undefined) {
        await writeText(join(packageRoot, "rule.json"), item.ruleCode);
    }
}
