import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test, { type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { strFromU8, unzipSync } from "fflate";
import { runCli } from "../src/cli.ts";
import { runBuildCommand } from "../src/commands/build.ts";
import { runCreateCommand } from "../src/commands/create.ts";
import { runPackageCommand } from "../src/commands/package.ts";
import { runValidateCommand } from "../src/commands/validate.ts";
import { validateEs3Policy } from "../src/extendscript/es3-policy.ts";
import type { CommandContext } from "../src/utils/diagnostics.ts";

const repositoryRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const schemaSource = join(repositoryRoot, "schemas", "package-metadata.schema.json");

test("create, validate, build, and package an ExtendScript package", async (context) => {
    const commandContext = await createTemporaryWorkspace(context);
    const create = await runCreateCommand(createArguments(), commandContext);
    assert.equal(create.exitCode, 0);
    const createExample = await runCreateCommand(createArguments(
        "example/hello_world",
        "photoshop.example.hello_world",
        "hello_world.jsx",
        "Hello World",
    ), commandContext);
    assert.equal(createExample.exitCode, 0);
    const createAdditionalPackage = await runCreateCommand(createArguments(
        "layer/rename",
        "photoshop.layer.rename",
        "rename.jsx",
        "Rename Layer",
    ), commandContext);
    assert.equal(createAdditionalPackage.exitCode, 0);

    const packageRoot = join(commandContext.repositoryRoot, "extend_script", "src", "document", "create");
    const entryPath = join(packageRoot, "create.jsx");
    const includeDirectory = join(packageRoot, "lib");
    await mkdir(includeDirectory, { recursive: true });
    await writeFile(join(includeDirectory, "helper.jsxinc"), "var includeMarker = \"included\";\n", "utf8");
    await writeFile(entryPath, [
        "#target photoshop",
        "#includepath \"lib\"",
        "#include \"helper.jsxinc\"",
        "#include \"helper.jsxinc\"",
        "(function () {",
        "    var result = includeMarker;",
        "}());",
        "",
    ].join("\n"), "utf8");

    const validation = await runValidateCommand([], commandContext);
    assert.equal(validation.exitCode, 0, JSON.stringify(validation.diagnostics));

    const build = await runBuildCommand([], commandContext);
    assert.equal(build.exitCode, 0);
    const buildEntry = join(
        commandContext.repositoryRoot,
        "extend_script",
        "build",
        "document",
        "create",
        "create.jsx",
    );
    const builtCode = await readFile(buildEntry, "utf8");
    assert.equal((builtCode.match(/@include-begin document\/create\/lib\/helper\.jsxinc/g) ?? []).length, 2);
    assert.doesNotMatch(builtCode, /^\s*#include\b/m);
    const buildMetadata = join(dirname(buildEntry), "package.metadata.json");
    assert.equal(JSON.parse(await readFile(buildMetadata, "utf8")).runtime.type, "extend_script");
    await readFile(join(
        commandContext.repositoryRoot,
        "extend_script",
        "build",
        "example",
        "hello_world",
        "package.metadata.json",
    ), "utf8");

    await writeFile(join(includeDirectory, "helper.jsxinc"), "var includeMarker = \"packaged\";\n", "utf8");
    const packaged = await runPackageCommand([], commandContext);
    assert.equal(packaged.exitCode, 0);

    const archivePath = join(
        commandContext.repositoryRoot,
        "extend_script",
        "dist",
        "extend_script.zip",
    );
    const archiveCode = await readFile(archivePath);
    const archive = unzipSync(archiveCode);
    assert.deepEqual(Object.keys(archive).sort(), [
        "document/create/create.jsx",
        "document/create/package.metadata.json",
        "layer/rename/package.metadata.json",
        "layer/rename/rename.jsx",
    ]);
    const packagedCode = strFromU8(archive["document/create/create.jsx"]);
    assert.match(packagedCode, /includeMarker = \"packaged\"/);
    assert.equal(
        JSON.parse(strFromU8(archive["document/create/package.metadata.json"])).runtime.type,
        "extend_script",
    );
    await assert.rejects(readFile(join(
        commandContext.repositoryRoot,
        "extend_script",
        "dist",
        "document",
        "create",
        "create.jsx",
    ), "utf8"));

    const selectedPackage = await runPackageCommand(["--id", "photoshop.document.create"], commandContext);
    assert.equal(selectedPackage.exitCode, 2);
    assert.ok(selectedPackage.diagnostics.some((diagnostic) => diagnostic.code === "CLI_USAGE"));
    assert.deepEqual(await readFile(archivePath), archiveCode);

    const repeatedPackage = await runPackageCommand([], commandContext);
    assert.equal(repeatedPackage.exitCode, 0);
    assert.deepEqual(await readFile(archivePath), archiveCode);

    await writeFile(entryPath, "const unsupported = true;\n", "utf8");
    const failedPackage = await runPackageCommand([], commandContext);
    assert.equal(failedPackage.exitCode, 1);
    assert.ok(failedPackage.diagnostics.some((diagnostic) => diagnostic.code === "ES3_SYNTAX"));
    assert.deepEqual(await readFile(archivePath), archiveCode);

    const duplicateCreate = await runCreateCommand(createArguments(), commandContext);
    assert.equal(duplicateCreate.exitCode, 1);
    assert.ok(duplicateCreate.diagnostics.some((diagnostic) => diagnostic.code === "PACKAGE_EXISTS"));
});

test("metadata schema and package path are enforced", async (context) => {
    const commandContext = await createTemporaryWorkspace(context);
    const invalidPath = await runCreateCommand(createArguments("../outside"), commandContext);
    assert.equal(invalidPath.exitCode, 1);
    assert.ok(invalidPath.diagnostics.some((diagnostic) => diagnostic.code === "PACKAGE_PATH"));

    assert.equal((await runCreateCommand(createArguments(), commandContext)).exitCode, 0);
    const metadataPath = join(
        commandContext.repositoryRoot,
        "extend_script",
        "src",
        "document",
        "create",
        "package.metadata.json",
    );
    const metadata = JSON.parse(await readFile(metadataPath, "utf8"));
    metadata.runtime.type = "uxp-script";
    await writeFile(metadataPath, JSON.stringify(metadata, undefined, 2), "utf8");

    const validation = await runValidateCommand([], commandContext);
    assert.equal(validation.exitCode, 1);
    assert.ok(validation.diagnostics.some((diagnostic) => diagnostic.code === "METADATA_SCHEMA"));
});

test("include validation rejects cycles, absolute paths, and source escapes", async (context) => {
    const commandContext = await createTemporaryWorkspace(context);
    assert.equal((await runCreateCommand(createArguments(), commandContext)).exitCode, 0);
    const packageRoot = join(commandContext.repositoryRoot, "extend_script", "src", "document", "create");
    const entryPath = join(packageRoot, "create.jsx");
    const includeDirectory = join(packageRoot, "lib");
    await mkdir(includeDirectory, { recursive: true });
    await writeFile(entryPath, "#include \"lib/a.jsxinc\"\n", "utf8");
    await writeFile(join(includeDirectory, "a.jsxinc"), "#include \"b.jsxinc\"\n", "utf8");
    await writeFile(join(includeDirectory, "b.jsxinc"), "#include \"a.jsxinc\"\n", "utf8");

    const cycle = await runValidateCommand([], commandContext);
    assert.equal(cycle.exitCode, 1);
    assert.ok(
        cycle.diagnostics.some((diagnostic) => diagnostic.code === "INCLUDE_CYCLE"),
        JSON.stringify(cycle.diagnostics),
    );

    await writeFile(entryPath, "#include \"C:/external.jsxinc\"\n", "utf8");
    const absolute = await runValidateCommand([], commandContext);
    assert.ok(absolute.diagnostics.some((diagnostic) => diagnostic.code === "INCLUDE_ABSOLUTE"));

    await writeFile(entryPath, "#include \"../../../outside.jsxinc\"\n", "utf8");
    const outside = await runValidateCommand([], commandContext);
    assert.ok(outside.diagnostics.some((diagnostic) => diagnostic.code === "INCLUDE_OUTSIDE_SOURCE"));

    await writeFile(entryPath, "/*\n#include \"missing.jsxinc\"\n*/\n(function () {}());\n", "utf8");
    const commentedDirective = await runValidateCommand([], commandContext);
    assert.equal(commentedDirective.exitCode, 0);
});

test("ES3 policy rejects unsupported syntax, runtime APIs, and undeclared interaction", () => {
    assert.deepEqual(validateEs3Policy("var value = 1;", "valid.jsx", false), []);
    assert.ok(validateEs3Policy("const value = 1;", "modern.jsx", false)
        .some((diagnostic) => diagnostic.code === "ES3_SYNTAX"));
    assert.ok(validateEs3Policy("require(\"photoshop\");", "uxp.jsx", false)
        .some((diagnostic) => diagnostic.code === "ES3_RUNTIME_API"));
    assert.ok(validateEs3Policy("alert(\"hello\");", "interactive.jsx", false)
        .some((diagnostic) => diagnostic.code === "ES3_INTERACTION"));
    assert.deepEqual(validateEs3Policy("alert(\"hello\");", "interactive.jsx", true), []);
});

test("CLI facade reports usage errors and supports an empty workspace", async (context) => {
    const commandContext = await createTemporaryWorkspace(context);
    assert.equal((await runCli(["unknown", "extend_script"], commandContext)).exitCode, 2);
    assert.equal((await runCli(["validate", "uxp-script"], commandContext)).exitCode, 2);

    const emptyValidation = await runCli(["validate", "extend_script"], commandContext);
    assert.equal(emptyValidation.exitCode, 0);
    assert.deepEqual(emptyValidation.messages, ["No ExtendScript packages found."]);
});

function createArguments(
    packagePath = "document/create",
    id = "photoshop.document.create",
    entry = "create.jsx",
    displayName = "Create Document",
): string[] {
    return [
        packagePath,
        "--id", id,
        "--entry", entry,
        "--version", "1.0.0",
        "--min-host", "24.0",
        "--display-name", displayName,
    ];
}

async function createTemporaryWorkspace(context: TestContext): Promise<CommandContext> {
    const temporaryRoot = await mkdtemp(join(tmpdir(), "dcctool-extendscript-"));
    context.after(async () => rm(temporaryRoot, { recursive: true, force: true }));
    await mkdir(join(temporaryRoot, "schemas"), { recursive: true });
    await copyFile(schemaSource, join(temporaryRoot, "schemas", "package-metadata.schema.json"));
    return { repositoryRoot: temporaryRoot };
}
