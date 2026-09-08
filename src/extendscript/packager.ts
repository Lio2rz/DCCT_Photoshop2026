import { join } from "node:path";
import { zipSync, type Zippable } from "fflate";
import { errorDiagnostic, type Diagnostic } from "../utils/diagnostics.ts";
import {
    readBinary,
    readOptionalBinary,
    replaceDirectoryAtomically,
    sha256,
    writeBinary,
} from "../utils/filesystem.ts";
import type { WorkspacePaths } from "../utils/paths.ts";
import type { BuildArtifact } from "./builder.ts";

export const EXTENDSCRIPT_ARCHIVE_NAME = "extend_script.zip";

const EXAMPLE_GROUP = "example";
const ZIP_TIMESTAMP = new Date(1980, 0, 1, 0, 0, 0);

export interface PackageArtifact {
    archivePath: string;
    packageCount: number;
    sha256: string;
}

export interface PackageResult {
    artifacts: PackageArtifact[];
    diagnostics: Diagnostic[];
}

interface PreparedPackage {
    artifact: BuildArtifact;
    entryCode: Uint8Array;
    metadataCode: Uint8Array;
    ruleCode?: Uint8Array;
}

export async function packageBuildArtifacts(
    paths: WorkspacePaths,
    buildArtifacts: BuildArtifact[],
): Promise<PackageResult> {
    const distributableArtifacts = buildArtifacts
        .filter((artifact) => artifact.packageRecord.relativeDirectory.split("/")[0] !== EXAMPLE_GROUP)
        .sort((left, right) => left.packageRecord.relativeDirectory.localeCompare(
            right.packageRecord.relativeDirectory,
            "en",
        ));

    let prepared: PreparedPackage[];
    const groupOrders = new Map<string, Uint8Array>();
    try {
        prepared = await Promise.all(distributableArtifacts.map(async (artifact) => ({
            artifact,
            entryCode: await readBinary(artifact.entryPath),
            metadataCode: await readBinary(artifact.metadataPath),
            ...(artifact.rulePath === undefined ? {} : { ruleCode: await readBinary(artifact.rulePath) }),
        })));
        const groups = new Set(distributableArtifacts.map((artifact) => (
            artifact.packageRecord.relativeDirectory.split("/")[0]
        )));
        for (const group of groups) {
            const orderCode = await readOptionalBinary(join(paths.buildRoot, group, "order.json"));
            if (orderCode !== undefined) {
                groupOrders.set(group, orderCode);
            }
        }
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

    const archivePath = join(paths.distributionRoot, EXTENDSCRIPT_ARCHIVE_NAME);
    let archiveCode: Uint8Array | undefined;
    try {
        if (prepared.length > 0) {
            const entries: Zippable = {};
            for (const item of prepared) {
                const packagePath = item.artifact.packageRecord.relativeDirectory;
                const entryPath = `${packagePath}/${item.artifact.packageRecord.metadata.runtime.entry}`;
                entries[entryPath] = item.entryCode;
                entries[`${packagePath}/package.metadata.json`] = item.metadataCode;
                if (item.ruleCode !== undefined) {
                    entries[`${packagePath}/rule.json`] = item.ruleCode;
                }
            }
            for (const [group, orderCode] of groupOrders) {
                entries[`${group}/order.json`] = orderCode;
            }
            archiveCode = zipSync(entries, { level: 9, mtime: ZIP_TIMESTAMP });
        }
    } catch (error) {
        return {
            artifacts: [],
            diagnostics: [errorDiagnostic(
                "PACKAGE_ZIP",
                error instanceof Error ? error.message : String(error),
                archivePath,
            )],
        };
    }

    try {
        await replaceDirectoryAtomically(paths.distributionRoot, async (temporaryRoot) => {
            if (archiveCode !== undefined) {
                await writeBinary(join(temporaryRoot, EXTENDSCRIPT_ARCHIVE_NAME), archiveCode);
            }
        });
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
        artifacts: archiveCode === undefined ? [] : [{
            archivePath,
            packageCount: prepared.length,
            sha256: sha256(archiveCode),
        }],
        diagnostics: [],
    };
}
