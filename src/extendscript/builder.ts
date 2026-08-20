import { join } from "node:path";
import { errorDiagnostic, type Diagnostic } from "../utils/diagnostics.ts";
import { replaceDirectoryAtomically, sha256, writeText } from "../utils/filesystem.ts";
import { fromPortablePath, type WorkspacePaths } from "../utils/paths.ts";
import type { ValidatedPackage } from "./validator.ts";

export interface BuildArtifact {
    packageRecord: ValidatedPackage["packageRecord"];
    outputPath: string;
    sha256: string;
}

export interface BuildResult {
    artifacts: BuildArtifact[];
    diagnostics: Diagnostic[];
}

export async function buildPackages(
    paths: WorkspacePaths,
    packages: ValidatedPackage[],
    replaceEntireRoot: boolean,
): Promise<BuildResult> {
    const artifacts = packages.map((validatedPackage) => ({
        packageRecord: validatedPackage.packageRecord,
        outputPath: join(
            fromPortablePath(paths.buildRoot, validatedPackage.packageRecord.relativeDirectory),
            ...validatedPackage.packageRecord.metadata.runtime.entry.split("/"),
        ),
        sha256: sha256(validatedPackage.bundledCode),
    }));

    try {
        if (replaceEntireRoot) {
            await replaceDirectoryAtomically(paths.buildRoot, async (temporaryRoot) => {
                for (const validatedPackage of packages) {
                    await writeBuiltPackage(temporaryRoot, validatedPackage);
                }
            });
        } else {
            for (const validatedPackage of packages) {
                const target = fromPortablePath(paths.buildRoot, validatedPackage.packageRecord.relativeDirectory);
                await replaceDirectoryAtomically(target, async (temporaryDirectory) => {
                    await writeText(
                        fromPortablePath(temporaryDirectory, validatedPackage.packageRecord.metadata.runtime.entry),
                        validatedPackage.bundledCode,
                    );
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

    return { artifacts, diagnostics: [] };
}

async function writeBuiltPackage(temporaryRoot: string, validatedPackage: ValidatedPackage): Promise<void> {
    const packageRoot = fromPortablePath(temporaryRoot, validatedPackage.packageRecord.relativeDirectory);
    await writeText(
        fromPortablePath(packageRoot, validatedPackage.packageRecord.metadata.runtime.entry),
        validatedPackage.bundledCode,
    );
}
