import { Ajv2020 } from "ajv/dist/2020.js";
import type { AnySchema, ValidateFunction } from "ajv";
import { readText } from "../utils/filesystem.ts";
import { errorDiagnostic, type Diagnostic } from "../utils/diagnostics.ts";

export interface ExtendScriptMetadata {
    schemaVersion: 1;
    id: string;
    category?: string;
    version: string;
    runtime: {
        type: "extend_script";
        entry: string;
    };
    host: {
        application: "photoshop";
        minVersion: string;
        maxVersion?: string;
    };
    testedVersions?: string[];
    displayName: Record<string, string>;
    description?: Record<string, string>;
    warning?: Record<string, string>;
    error?: Record<string, string>;
    interactive?: boolean;
}

export interface MetadataLoadResult {
    metadata?: ExtendScriptMetadata;
    diagnostics: Diagnostic[];
}

export async function createMetadataValidator(schemaPath: string): Promise<ValidateFunction> {
    const schemaText = await readText(schemaPath);
    const schema = JSON.parse(schemaText) as AnySchema;
    const ajv = new Ajv2020({ allErrors: true, strict: true });
    return ajv.compile(schema);
}

export async function loadMetadata(path: string, validate: ValidateFunction): Promise<MetadataLoadResult> {
    let value: unknown;

    try {
        value = JSON.parse(await readText(path));
    } catch (error) {
        return {
            diagnostics: [errorDiagnostic("METADATA_JSON", getErrorMessage(error), path)],
        };
    }

    const diagnostics = validateMetadataValue(value, validate, path);
    if (diagnostics.length > 0) {
        return { diagnostics };
    }

    return { metadata: value as ExtendScriptMetadata, diagnostics: [] };
}

export function validateMetadataValue(value: unknown, validate: ValidateFunction, path: string): Diagnostic[] {
    if (validate(value)) {
        return [];
    }

    return (validate.errors ?? []).map((issue) => errorDiagnostic(
        "METADATA_SCHEMA",
        `${issue.instancePath || "/"} ${issue.message ?? "is invalid"}`,
        path,
    ));
}

export function compareHostVersions(left: string, right: string): number {
    const leftParts = left.split(".").map(Number);
    const rightParts = right.split(".").map(Number);
    const length = Math.max(leftParts.length, rightParts.length);

    for (let index = 0; index < length; index += 1) {
        const difference = (leftParts[index] ?? 0) - (rightParts[index] ?? 0);
        if (difference !== 0) {
            return difference;
        }
    }

    return 0;
}

export function serializeMetadata(metadata: ExtendScriptMetadata): string {
    return JSON.stringify(metadata, undefined, 2);
}

function getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}
