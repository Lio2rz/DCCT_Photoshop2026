import { join } from "node:path";
import { createDirectoryAtomically, pathExists, writeText } from "../utils/filesystem.ts";
import { errorDiagnostic, type Diagnostic } from "../utils/diagnostics.ts";
import {
    fromPortablePath,
    isPathInside,
    normalizePackagePath,
    type WorkspacePaths,
} from "../utils/paths.ts";
import {
    compareHostVersions,
    createMetadataValidator,
    serializeMetadata,
    validateMetadataValue,
    type ExtendScriptMetadata,
} from "./metadata.ts";

export interface ScaffoldOptions {
    packagePath: string;
    id: string;
    entry: string;
    version: string;
    minimumHostVersion: string;
    maximumHostVersion?: string;
    displayName: string;
    description?: string;
    interactive: boolean;
}

export interface ScaffoldResult {
    directory?: string;
    diagnostics: Diagnostic[];
}

export async function scaffoldPackage(paths: WorkspacePaths, options: ScaffoldOptions): Promise<ScaffoldResult> {
    const normalizedPackagePath = normalizePackagePath(options.packagePath);
    if (normalizedPackagePath === undefined) {
        return {
            diagnostics: [errorDiagnostic(
                "PACKAGE_PATH",
                "Package path must be <snake_case group>/<snake_case package>; _shared is reserved.",
            )],
        };
    }

    const metadata: ExtendScriptMetadata = {
        schemaVersion: 1,
        id: options.id,
        version: options.version,
        runtime: {
            type: "extend-script",
            entry: options.entry,
        },
        host: {
            application: "photoshop",
            minVersion: options.minimumHostVersion,
            ...(options.maximumHostVersion === undefined ? {} : { maxVersion: options.maximumHostVersion }),
        },
        displayName: {
            "en-US": options.displayName,
        },
        ...(options.description === undefined ? {} : { description: { "en-US": options.description } }),
        interactive: options.interactive,
    };

    const metadataPath = join(paths.sourceRoot, ...normalizedPackagePath.split("/"), "package.metadata.json");
    const validator = await createMetadataValidator(paths.metadataSchema);
    const diagnostics = validateMetadataValue(metadata, validator, metadataPath);
    if (options.maximumHostVersion !== undefined
        && compareHostVersions(options.minimumHostVersion, options.maximumHostVersion) > 0) {
        diagnostics.push(errorDiagnostic(
            "HOST_VERSION_RANGE",
            "--min-host must not be greater than --max-host.",
        ));
    }
    if (diagnostics.length > 0) {
        return { diagnostics };
    }

    const targetDirectory = fromPortablePath(paths.sourceRoot, normalizedPackagePath);
    const entryPath = fromPortablePath(targetDirectory, options.entry);
    if (!isPathInside(targetDirectory, entryPath)) {
        return { diagnostics: [errorDiagnostic("ENTRY_OUTSIDE_PACKAGE", "Entry must stay inside the package.")] };
    }
    if (await pathExists(targetDirectory)) {
        return {
            diagnostics: [errorDiagnostic("PACKAGE_EXISTS", "Package directory already exists.", targetDirectory)],
        };
    }

    try {
        await createDirectoryAtomically(targetDirectory, async (temporaryDirectory) => {
            await writeText(fromPortablePath(temporaryDirectory, options.entry), createEntryTemplate(options.id));
            await writeText(join(temporaryDirectory, "package.metadata.json"), serializeMetadata(metadata));
        });
    } catch (error) {
        return {
            diagnostics: [errorDiagnostic(
                "SCAFFOLD_WRITE",
                error instanceof Error ? error.message : String(error),
                targetDirectory,
            )],
        };
    }

    return { directory: targetDirectory, diagnostics: [] };
}

function createEntryTemplate(capabilityId: string): string {
    return `#target photoshop

// Capability: ${capabilityId}
(function () {
    // TODO: implement the ExtendScript capability.
}());`;
}
