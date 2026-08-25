import { readFile } from "node:fs/promises";
import { Ajv2020 } from "ajv/dist/2020.js";
import type { AnySchema, ValidateFunction } from "ajv";
import { errorDiagnostic, type Diagnostic } from "../utils/diagnostics.ts";
import type { RuleCheckRequest, RuleManifest } from "./types.ts";

export interface RuleManifestLoadResult {
    manifest?: RuleManifest;
    diagnostics: Diagnostic[];
}

export async function createJsonValidator(schemaPath: string): Promise<ValidateFunction> {
    const schema = JSON.parse(await readFile(schemaPath, "utf8")) as AnySchema;
    return new Ajv2020({ allErrors: true, strict: true }).compile(schema);
}

export async function loadRuleManifest(
    path: string,
    validate: ValidateFunction,
): Promise<RuleManifestLoadResult> {
    const loaded = await loadJson(path, "RULE_JSON");
    if (loaded.value === undefined) {
        return { diagnostics: loaded.diagnostics };
    }
    const diagnostics = validateJson(loaded.value, validate, path, "RULE_SCHEMA");
    const manifest = loaded.value as RuleManifest;
    if (diagnostics.length === 0) {
        diagnostics.push(...validateParameterDefinitions(manifest, path));
        diagnostics.push(...validateParameterRelations(manifest, path));
        diagnostics.push(...validateCapabilityRequirements(manifest, path));
    }
    return diagnostics.length === 0
        ? { manifest, diagnostics: [] }
        : { diagnostics };
}

export async function loadRuleCheckRequest(
    path: string,
    validate: ValidateFunction,
): Promise<{ request?: RuleCheckRequest; diagnostics: Diagnostic[] }> {
    const loaded = await loadJson(path, "CHECK_REQUEST_JSON");
    if (loaded.value === undefined) {
        return { diagnostics: loaded.diagnostics };
    }
    const diagnostics = validateJson(loaded.value, validate, path, "CHECK_REQUEST_SCHEMA");
    return diagnostics.length === 0
        ? { request: loaded.value as RuleCheckRequest, diagnostics: [] }
        : { diagnostics };
}

export function serializeRuleManifest(manifest: RuleManifest): string {
    return JSON.stringify(manifest, undefined, 2);
}

function validateCapabilityRequirements(manifest: RuleManifest, path: string): Diagnostic[] {
    if (manifest.checker !== "photoshop.qa.layerNamingMeaningCheck") {
        return [];
    }
    const requirements = manifest.compatibility?.requiredCapabilities ?? [];
    const lexicons = requirements.filter((requirement) => requirement.type === "lexicon");
    return lexicons.length === 1
        ? []
        : [errorDiagnostic(
            "RULE_CAPABILITY_REQUIRED",
            "The layer naming meaning Checker requires exactly one lexicon capability.",
            path,
        )];
}

async function loadJson(
    path: string,
    code: string,
): Promise<{ value?: unknown; diagnostics: Diagnostic[] }> {
    try {
        return { value: JSON.parse(await readFile(path, "utf8")) as unknown, diagnostics: [] };
    } catch (error) {
        return {
            diagnostics: [errorDiagnostic(
                code,
                error instanceof Error ? error.message : String(error),
                path,
            )],
        };
    }
}

function validateJson(
    value: unknown,
    validate: ValidateFunction,
    path: string,
    code: string,
): Diagnostic[] {
    if (validate(value)) {
        return [];
    }
    return (validate.errors ?? []).map((issue) => errorDiagnostic(
        code,
        `${issue.instancePath || "/"} ${issue.message ?? "is invalid"}`,
        path,
    ));
}

function validateParameterDefinitions(manifest: RuleManifest, path: string): Diagnostic[] {
    const diagnostics: Diagnostic[] = [];
    for (const [key, definition] of Object.entries(manifest.parameters ?? {})) {
        if (definition.type === "select") {
            const options = definition.options ?? [];
            const values = new Set(options.map((option) => `${typeof option.value}:${String(option.value)}`));
            if (values.size !== options.length) {
                diagnostics.push(errorDiagnostic(
                    "RULE_PARAMETER_OPTIONS",
                    `Select parameter ${key} must contain unique option values.`,
                    path,
                ));
            }
            if (definition.default !== undefined
                && !options.some((option) => option.value === definition.default)) {
                diagnostics.push(errorDiagnostic(
                    "RULE_PARAMETER_DEFAULT",
                    `Default for select parameter ${key} must match an option value.`,
                    path,
                ));
            }
            continue;
        }
        if (definition.minimum !== undefined && definition.maximum !== undefined
            && definition.minimum > definition.maximum) {
            diagnostics.push(errorDiagnostic(
                "RULE_PARAMETER_RANGE",
                `Minimum for parameter ${key} must not exceed its maximum.`,
                path,
            ));
        }
        if (definition.type === "integer"
            && (definition.minimum !== undefined && !Number.isInteger(definition.minimum)
                || definition.maximum !== undefined && !Number.isInteger(definition.maximum))) {
            diagnostics.push(errorDiagnostic(
                "RULE_PARAMETER_RANGE",
                `Bounds for integer parameter ${key} must be integers.`,
                path,
            ));
        }
        if (typeof definition.default === "number"
            && (definition.minimum !== undefined && definition.default < definition.minimum
                || definition.maximum !== undefined && definition.default > definition.maximum)) {
            diagnostics.push(errorDiagnostic(
                "RULE_PARAMETER_DEFAULT",
                `Default for parameter ${key} must be within its declared range.`,
                path,
            ));
        }
    }
    return diagnostics;
}

function validateParameterRelations(manifest: RuleManifest, path: string): Diagnostic[] {
    const definitions = manifest.parameters ?? {};
    const diagnostics: Diagnostic[] = [];
    for (const relation of manifest.parameterRelations ?? []) {
        const left = definitions[relation.left];
        const right = definitions[relation.right];
        if (left === undefined || right === undefined || left.type === "select" || right.type === "select") {
            diagnostics.push(errorDiagnostic(
                "RULE_PARAMETER_RELATION",
                `Parameter relation ${relation.left} ${relation.op} ${relation.right} must reference numeric parameters.`,
                path,
            ));
        }
    }
    return diagnostics;
}
