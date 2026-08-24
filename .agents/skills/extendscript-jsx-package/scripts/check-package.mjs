#!/usr/bin/env node

import { readFile, readdir, stat } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packagePath = process.argv[2]?.replaceAll("\\", "/");
const packagePattern = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*\/[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/;
const errors = [];

if (packagePath === undefined || !packagePattern.test(packagePath) || packagePath.split("/").includes("_shared")) {
    console.error("Usage: node check-package.mjs <snake_case group>/<snake_case package>");
    process.exit(2);
}

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDirectory, "../../../..");
const packageDirectory = join(repositoryRoot, "extend_script", "src", ...packagePath.split("/"));
const metadataPath = join(packageDirectory, "package.metadata.json");

function report(message) {
    errors.push(message);
}

async function readJson(path, label) {
    let text;
    try {
        text = await readFile(path, "utf8");
    } catch (error) {
        report(`${label} is unavailable: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
    }

    let value;
    try {
        value = JSON.parse(text);
    } catch (error) {
        report(`${label} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
    }

    const canonical = `${JSON.stringify(value, undefined, 2).replaceAll("\n", "\r\n")}\r\n`;
    if (text !== canonical) {
        report(`${label} must use stable two-space JSON formatting, CRLF, and one trailing newline.`);
    }
    return value;
}

function isObject(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireString(value, path) {
    if (typeof value !== "string" || value.trim() === "") {
        report(`${path} must be a non-empty string.`);
        return false;
    }
    return true;
}

function validateMetadata(metadata) {
    if (!isObject(metadata)) {
        report("package.metadata.json must contain an object.");
        return undefined;
    }
    if (metadata.schemaVersion !== 1) {
        report("package.metadata.json schemaVersion must be 1.");
    }
    if (requireString(metadata.id, "metadata.id")
        && !/^photoshop\.[a-z][a-z0-9]*(?:_[a-z0-9]+)*\.[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/.test(metadata.id)) {
        report("metadata.id does not match the Capability ID convention.");
    }
    if (metadata.category !== undefined) {
        requireString(metadata.category, "metadata.category");
    }
    if (requireString(metadata.version, "metadata.version")
        && !/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.test(metadata.version)) {
        report("metadata.version must be a three-part semantic version.");
    }
    if (!isObject(metadata.runtime) || metadata.runtime.type !== "extend_script"
        || !requireString(metadata.runtime?.entry, "metadata.runtime.entry")) {
        report("metadata.runtime must identify an ExtendScript entry.");
        return undefined;
    }
    if (!/^(?:[a-z][a-z0-9]*(?:_[a-z0-9]+)*\/)*[a-z][a-z0-9]*(?:_[a-z0-9]+)*\.jsx$/.test(
        metadata.runtime.entry,
    )) {
        report("metadata.runtime.entry must be a package-relative snake_case .jsx path.");
    }
    if (!isObject(metadata.host) || metadata.host.application !== "photoshop"
        || !/^\d+(?:\.\d+){1,2}$/.test(metadata.host?.minVersion ?? "")) {
        report("metadata.host must identify Photoshop and a numeric minVersion.");
    }
    if (!isObject(metadata.displayName) || Object.keys(metadata.displayName).length === 0) {
        report("metadata.displayName must contain at least one locale.");
    }
    if (metadata.interactive !== undefined && typeof metadata.interactive !== "boolean") {
        report("metadata.interactive must be boolean when present.");
    }
    return metadata.runtime.entry;
}

const predicateOperators = new Set([
    "eq", "neq", "gt", "gte", "lt", "lte", "in", "notIn", "exists", "notExists", "matches",
]);
const assertionOperators = new Set([
    ...predicateOperators, "empty", "notEmpty", "countEq", "countLte", "countGte",
]);
const operatorsWithoutValue = new Set(["exists", "notExists", "empty", "notEmpty"]);

function validateCondition(condition, path) {
    if (!isObject(condition)) {
        report(`${path} must be a condition object.`);
        return;
    }
    const forms = ["all", "any", "not"].filter((key) => key in condition);
    const predicate = "field" in condition || "op" in condition || "value" in condition;
    if (forms.length + Number(predicate) !== 1) {
        report(`${path} must contain exactly one predicate, all, any, or not form.`);
        return;
    }
    if (forms[0] === "not") {
        validateCondition(condition.not, `${path}.not`);
        return;
    }
    if (forms.length === 1) {
        const items = condition[forms[0]];
        if (!Array.isArray(items) || items.length === 0) {
            report(`${path}.${forms[0]} must be a non-empty array.`);
            return;
        }
        items.forEach((item, index) => validateCondition(item, `${path}.${forms[0]}[${index}]`));
        return;
    }
    requireString(condition.field, `${path}.field`);
    if (!predicateOperators.has(condition.op)) {
        report(`${path}.op is not a supported predicate operator.`);
    }
    if (!operatorsWithoutValue.has(condition.op) && !("value" in condition)) {
        report(`${path}.value is required for ${condition.op}.`);
    }
}

function findForbiddenManifestKey(value, path = "rule") {
    if (Array.isArray(value)) {
        value.forEach((item, index) => findForbiddenManifestKey(item, `${path}[${index}]`));
        return;
    }
    if (!isObject(value)) {
        return;
    }
    for (const [key, child] of Object.entries(value)) {
        if (["expression", "script", "eval", "map", "filter", "reduce", "foreach"].includes(key)) {
            report(`${path}.${key} is programmable content and is not allowed.`);
        }
        findForbiddenManifestKey(child, `${path}.${key}`);
    }
}

function validateRule(rule, metadataId) {
    if (!isObject(rule)) {
        report("rule.json must contain an object.");
        return;
    }
    findForbiddenManifestKey(rule);
    if (rule.schemaVersion !== 1) {
        report("rule.schemaVersion must be 1.");
    }
    ["id", "severity", "checker"].forEach((key) => requireString(rule[key], `rule.${key}`));
    if (rule.category !== undefined) {
        report("rule.category is not allowed; use metadata.category for Package classification.");
    }
    if (rule.name !== undefined) {
        report("rule.name is not allowed; use metadata.displayName for localized names.");
    }
    if (typeof rule.id === "string" && typeof metadataId === "string" && rule.id !== metadataId) {
        report(`rule.id must match metadata.id (${metadataId}).`);
    }
    if (typeof rule.checker === "string" && !/^[a-z][A-Za-z0-9]*(?:\.[a-z][A-Za-z0-9]*)+$/.test(rule.checker)) {
        report("rule.checker must be a namespaced Checker Registry key.");
    }
    if (rule.compatibility !== undefined && !isObject(rule.compatibility)) {
        report("rule.compatibility must be an object when present.");
    }
    if (rule.appliesWhen !== undefined) {
        validateCondition(rule.appliesWhen, "rule.appliesWhen");
    }
    if (rule.target !== undefined) {
        if (!isObject(rule.target) || !requireString(rule.target?.type, "rule.target.type")) {
            report("rule.target must identify a target type.");
        } else if (rule.target.where !== undefined) {
            validateCondition(rule.target.where, "rule.target.where");
        }
    }
    if (rule.parameters !== undefined && !isObject(rule.parameters)) {
        report("rule.parameters must be an object when present.");
    }
    if (rule.assertion !== undefined) {
        if (!isObject(rule.assertion) || !assertionOperators.has(rule.assertion?.op)) {
            report("rule.assertion.op is not supported.");
        } else if (!operatorsWithoutValue.has(rule.assertion.op) && !("value" in rule.assertion)) {
            report(`rule.assertion.value is required for ${rule.assertion.op}.`);
        }
    }
}

async function collectFiles(directory) {
    const results = [];
    for (const entry of await readdir(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) {
            results.push(...await collectFiles(path));
        } else if (entry.isFile()) {
            results.push(path);
        }
    }
    return results.sort((left, right) => left.localeCompare(right, "en"));
}

let packageStat;
try {
    packageStat = await stat(packageDirectory);
} catch {
    packageStat = undefined;
}
if (!packageStat?.isDirectory()) {
    console.error(`Package directory does not exist: ${packageDirectory}`);
    process.exit(1);
}

const metadata = await readJson(metadataPath, "package.metadata.json");
const entry = metadata === undefined ? undefined : validateMetadata(metadata);
if (entry !== undefined) {
    const entryPath = resolve(packageDirectory, entry);
    const relativeEntry = relative(packageDirectory, entryPath);
    if (relativeEntry.startsWith("..") || isAbsolute(relativeEntry)) {
        report("metadata.runtime.entry escapes the Package directory.");
    } else {
        try {
            const entryCode = await readFile(entryPath, "utf8");
            if (entryCode.split(/\r?\n/, 1)[0] !== `// Capability: ${metadata.id}`) {
                report("The JSX entry must start with the matching Capability comment.");
            }
        } catch (error) {
            report(`The JSX entry is unavailable: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
}

const rulePath = join(packageDirectory, "rule.json");
try {
    if ((await stat(rulePath)).isFile()) {
        if (metadata !== undefined && metadata.category === undefined) {
            report("metadata.category is required when rule.json is present.");
        }
        const rule = await readJson(rulePath, "rule.json");
        if (rule !== undefined) {
            validateRule(rule, metadata?.id);
        }
    }
} catch {
    // A regular Package does not require a Rule Manifest.
}

for (const path of await collectFiles(packageDirectory)) {
    const relativePath = relative(packageDirectory, path).replaceAll("\\", "/");
    if (relativePath !== "package.metadata.json" && relativePath !== "rule.json"
        && !/\.(?:jsx|jsxinc)$/i.test(relativePath)) {
        report(`Unsupported ExtendScript source Package file: ${relativePath}`);
    }
    const text = await readFile(path, "utf8");
    if (/(?<!\r)\n/.test(text)) {
        report(`${relativePath} contains non-CRLF line endings.`);
    }
    text.split(/\r?\n/).forEach((line, index) => {
        if (line.length > 120) {
            report(`${relativePath}:${index + 1} exceeds 120 characters.`);
        }
    });
}

if (errors.length > 0) {
    errors.forEach((error) => console.error(`ERROR: ${error}`));
    process.exit(1);
}

console.log(`Package contract valid: ${packagePath}`);
