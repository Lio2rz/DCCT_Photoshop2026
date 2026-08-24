#!/usr/bin/env node

import { readFile, readdir, stat } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runValidateCommand } from "../../../../src/commands/validate.ts";
import { formatDiagnostic } from "../../../../src/utils/diagnostics.ts";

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

async function runOfficialValidation() {
    const validation = await runValidateCommand(["--path", packagePath], { repositoryRoot });
    if (validation.exitCode !== 0) {
        validation.diagnostics.forEach((diagnostic) => console.error(formatDiagnostic(diagnostic)));
        validation.messages.forEach((message) => console.error(message));
        process.exit(validation.exitCode);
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

await runOfficialValidation();

const metadata = JSON.parse(await readFile(metadataPath, "utf8"));
const entryPath = resolve(packageDirectory, metadata.runtime.entry);
const relativeEntry = relative(packageDirectory, entryPath);
if (relativeEntry.startsWith("..") || isAbsolute(relativeEntry)) {
    report("metadata.runtime.entry escapes the Package directory.");
} else {
    const entryCode = await readFile(entryPath, "utf8");
    if (entryCode.split(/\r?\n/, 1)[0] !== `// Capability: ${metadata.id}`) {
        report("The JSX entry must start with the matching Capability comment.");
    }
}

for (const path of await collectFiles(packageDirectory)) {
    const relativePath = relative(packageDirectory, path).replaceAll("\\", "/");
    if (relativePath !== "package.metadata.json" && relativePath !== "rule.json"
        && !/\.(?:jsx|jsxinc)$/i.test(relativePath)) {
        report(`Unsupported ExtendScript source Package file: ${relativePath}`);
    }
    const text = await readFile(path, "utf8");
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

console.log(`Package supplemental checks passed: ${packagePath}`);
