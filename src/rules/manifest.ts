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
        diagnostics.push(...validateParameterDefaults(manifest, path));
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

function validateParameterDefaults(manifest: RuleManifest, path: string): Diagnostic[] {
    const diagnostics: Diagnostic[] = [];
    for (const [key, definition] of Object.entries(manifest.parameters ?? {})) {
        if (definition.type !== "select") {
            continue;
        }
        const options = definition.options?.split("|") ?? [];
        if (options.length === 0 || options.some((option) => option.length === 0)) {
            diagnostics.push(errorDiagnostic(
                "RULE_PARAMETER_OPTIONS",
                `Select parameter ${key} must contain non-empty pipe-delimited options.`,
                path,
            ));
        }
        if (definition.default !== undefined
            && (typeof definition.default !== "number"
                || !Number.isInteger(definition.default)
                || definition.default < 0
                || definition.default >= options.length)) {
            diagnostics.push(errorDiagnostic(
                "RULE_PARAMETER_DEFAULT",
                `Default for select parameter ${key} must be a valid option index.`,
                path,
            ));
        }
    }
    return diagnostics;
}
