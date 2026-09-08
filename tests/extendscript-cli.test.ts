import assert from "node:assert/strict";
import { copyFile, cp, mkdir, mkdtemp, readdir, readFile, realpath, rm, rmdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test, { type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { strFromU8, unzipSync } from "fflate";
import { runCli } from "../src/cli.ts";
import { runBuildCommand } from "../src/commands/build.ts";
import { runCreateCommand } from "../src/commands/create.ts";
import { runExecuteCommand } from "../src/commands/execute.ts";
import { runPackageCommand } from "../src/commands/package.ts";
import { runValidateCommand } from "../src/commands/validate.ts";
import { buildPackages } from "../src/extendscript/builder.ts";
import { validateEs3Policy } from "../src/extendscript/es3-policy.ts";
import { createMetadataValidator, type ExtendScriptMetadata } from "../src/extendscript/metadata.ts";
import { packageBuildArtifacts } from "../src/extendscript/packager.ts";
import { validateWorkspace } from "../src/extendscript/validator.ts";
import {
    executeExtendScriptFile,
    type ExtendScriptExecutionRequest,
    type ProcessRequest,
} from "../src/extendscript/executor.ts";
import type { CommandContext } from "../src/utils/diagnostics.ts";
import { createWorkspacePaths } from "../src/utils/paths.ts";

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
    assert.equal((builtCode.match(/dcctool-source-begin document\/create\/lib\/helper\.jsxinc/g) ?? []).length, 2);
    assert.doesNotMatch(builtCode, /@include/);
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

test("metadata warning and error accept optional localized templates and reject malformed values", async () => {
    const validate = await createMetadataValidator(schemaSource);
    const metadata: ExtendScriptMetadata = JSON.parse(await readFile(join(
        repositoryRoot, "extend_script", "src", "qa", "resolution_check", "package.metadata.json",
    ), "utf8"));
    delete metadata.warning;
    delete metadata.error;
    assert.equal(validate(metadata), true, JSON.stringify(validate.errors));

    for (const field of ["warning", "error"] as const) {
        const valid = {
            "en-US": "Unable to check: {message}.",
            "zh-CN": "无法检查：{message}。",
            "zh-TW": "無法檢查：{message}。",
            "ja-JP": "確認できません：{message}。",
        };
        assert.equal(validate({ ...metadata, [field]: valid }), true, JSON.stringify(validate.errors));
        const invalidValues = [
            {}, null, [], "message", { "en-US": "" }, { "zh-CN": " \t\n" },
            { "zh_CN": "message" }, { "en-US": 1 }, { "en-US": { message: "nested" } },
        ];
        for (const value of invalidValues) {
            assert.equal(validate({ ...metadata, [field]: value }), false, `${field}: ${JSON.stringify(value)}`);
        }
    }
});

test("all QA packages provide distinct execution warnings and failed-check errors in four languages", async () => {
    const qaRoot = join(repositoryRoot, "extend_script", "src", "qa");
    const metadataPaths = (await readdir(qaRoot, { recursive: true }))
        .filter((path) => path.endsWith("package.metadata.json"));
    assert.equal(metadataPaths.length, 19);
    const locales = ["en-US", "ja-JP", "zh-CN", "zh-TW"];
    const withExpected = new Set([
        "ps_version", "resolution_check", "color_mode_check", "color_threshold_value",
        "background_exist", "alpha_bit_count", "total_layers",
    ]);
    const validate = await createMetadataValidator(schemaSource);

    for (const path of metadataPaths) {
        const metadata: ExtendScriptMetadata = JSON.parse(await readFile(join(qaRoot, path), "utf8"));
        assert.equal(validate(metadata), true, `${path}: ${JSON.stringify(validate.errors)}`);
        const packageName = metadata.id.split(".").at(-1)!;
        for (const field of ["warning", "error"] as const) {
            const templates = metadata[field];
            assert.ok(templates, `${path}: missing ${field}`);
            assert.deepEqual(Object.keys(templates).sort(), locales, `${path}: ${field} locales`);
            const expectedTokens = field === "warning" ? ["message"]
                : withExpected.has(packageName) ? ["actual", "expected"] : ["actual"];
            for (const locale of locales) {
                const template: string = templates[locale];
                const label = `${path}: ${field}.${locale}`;
                assert.match(template, /\S/, label);
                const tokens: string[] = [...template.matchAll(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g)]
                    .map((match) => match[1]);
                assert.deepEqual([...new Set(tokens)].sort(), expectedTokens, label);
                assert.doesNotMatch(template.replace(/\{(?:message|actual|expected)\}/g, ""), /[{}]/, label);
                assert.notEqual(metadata.warning?.[locale], metadata.error?.[locale], label);
            }
        }
    }
});

test("QA order lists every package in requirements C01 through C19 order", async () => {
    const qaRoot = join(repositoryRoot, "extend_script", "src", "qa");
    const requirements = await readFile(join(
        repositoryRoot, "docs", "2026-08-21-ps-qa-checks-requirements.md",
    ), "utf8");
    const checks = [...requirements.matchAll(/^### (C\d{2}) (\w+) /gm)];
    assert.deepEqual(checks.map((match) => match[1]), Array.from(
        { length: 19 }, (_, index) => `C${String(index + 1).padStart(2, "0")}`,
    ));
    const expectedOrder = checks.map((match) => match[2]
        .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
        .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
        .toLowerCase());
    const order: string[] = JSON.parse(await readFile(join(qaRoot, "order.json"), "utf8"));
    assert.deepEqual(order, expectedOrder);
    assert.equal(new Set(order).size, 19);
    const packageNames = (await readdir(qaRoot, { withFileTypes: true }))
        .filter((entry) => entry.isDirectory() && entry.name !== "_shared")
        .map((entry) => entry.name);
    assert.deepEqual([...order].sort(), packageNames.sort());
    for (const name of order) {
        const metadata = JSON.parse(await readFile(join(qaRoot, name, "package.metadata.json"), "utf8"));
        assert.equal(metadata.id, `photoshop.qa.${name}`);
    }
});

test("build and ZIP packaging preserve every QA localized template and group order", async (context) => {
    const commandContext = await createTemporaryWorkspace(context);
    await copyFile(
        join(repositoryRoot, "schemas", "rule-manifest.schema.json"),
        join(commandContext.repositoryRoot, "schemas", "rule-manifest.schema.json"),
    );
    const sourceRoot = join(repositoryRoot, "extend_script", "src", "qa");
    await cp(sourceRoot, join(commandContext.repositoryRoot, "extend_script", "src", "qa"), { recursive: true });
    const metadataPaths = (await readdir(sourceRoot, { recursive: true }))
        .filter((path) => path.endsWith("package.metadata.json"));
    const build = await runBuildCommand([], commandContext);
    assert.equal(build.exitCode, 0, JSON.stringify(build.diagnostics));
    const orderCode = await readFile(join(sourceRoot, "order.json"));
    assert.deepEqual(await readFile(join(
        commandContext.repositoryRoot, "extend_script", "build", "qa", "order.json",
    )), orderCode);
    for (const path of metadataPaths) {
        const source = JSON.parse(await readFile(join(sourceRoot, path), "utf8"));
        const built = JSON.parse(await readFile(join(
            commandContext.repositoryRoot, "extend_script", "build", "qa", path,
        ), "utf8"));
        assert.deepEqual(built, source, path);
    }

    const packaged = await runPackageCommand([], commandContext);
    assert.equal(packaged.exitCode, 0, JSON.stringify(packaged.diagnostics));
    const archive = unzipSync(await readFile(join(
        commandContext.repositoryRoot, "extend_script", "dist", "extend_script.zip",
    )));
    assert.equal(Object.keys(archive).filter((path) => path.endsWith("package.metadata.json")).length, 19);
    assert.deepEqual(Buffer.from(archive["qa/order.json"]), orderCode);
    assert.equal(Object.keys(archive).filter((path) => path.endsWith("/order.json")).length, 1);
    for (const path of metadataPaths) {
        const source = JSON.parse(await readFile(join(sourceRoot, path), "utf8"));
        const archived = JSON.parse(strFromU8(archive[`qa/${path.replaceAll("\\", "/")}`]));
        assert.deepEqual(archived, source, path);
    }
});

test("full and selected builds sync complete group orders and preserve sibling packages", async (context) => {
    const commandContext = await createTemporaryWorkspace(context);
    const paths = createWorkspacePaths(commandContext.repositoryRoot);
    for (const [group, name] of [["document", "create"], ["document", "close"], ["layer", "rename"]]) {
        const created = await runCreateCommand(createArguments(
            `${group}/${name}`, `photoshop.${group}.${name}`, `${name}.jsx`, name,
        ), commandContext);
        assert.equal(created.exitCode, 0);
    }
    const sourceOrder = join(paths.sourceRoot, "document", "order.json");
    const builtOrder = join(paths.buildRoot, "document", "order.json");
    const originalOrder = Buffer.from('[\n  "close",\r\n  "create"\n]\n');
    const layerOrder = Buffer.from('["rename"]');
    await writeFile(sourceOrder, originalOrder);
    await writeFile(join(paths.sourceRoot, "layer", "order.json"), layerOrder);

    assert.equal((await runBuildCommand(["--path", "document/create"], commandContext)).exitCode, 0);
    assert.deepEqual(await readFile(builtOrder), originalOrder);
    await assert.rejects(readFile(join(paths.buildRoot, "document", "close", "close.jsx")), { code: "ENOENT" });
    assert.equal((await runBuildCommand([], commandContext)).exitCode, 0);
    assert.deepEqual(await readFile(builtOrder), originalOrder);
    const siblingEntry = join(paths.buildRoot, "document", "close", "close.jsx");
    const siblingCode = await readFile(siblingEntry);

    const updatedOrder = Buffer.from('[ "create", "close" ]\n');
    await writeFile(sourceOrder, updatedOrder);
    await writeFile(join(paths.sourceRoot, "layer", "order.json"), '[ "rename" ]\n');
    await writeFile(join(paths.sourceRoot, "document", "create", "create.jsx"), "var updatedEntry = true;\n");
    assert.equal((await runBuildCommand(["--id", "photoshop.document.create"], commandContext)).exitCode, 0);
    assert.deepEqual(await readFile(builtOrder), updatedOrder);
    assert.deepEqual(await readFile(siblingEntry), siblingCode);
    assert.deepEqual(await readFile(join(paths.buildRoot, "layer", "order.json")), layerOrder);
    assert.match(await readFile(join(paths.buildRoot, "document", "create", "create.jsx"), "utf8"), /updatedEntry/);

    await rm(sourceOrder);
    assert.equal((await runBuildCommand(["--path", "document/create"], commandContext)).exitCode, 0);
    await assert.rejects(readFile(builtOrder), { code: "ENOENT" });
    assert.deepEqual(await readFile(siblingEntry), siblingCode);
    await writeFile(sourceOrder, updatedOrder);
    assert.equal((await runBuildCommand([], commandContext)).exitCode, 0);
    assert.deepEqual(await readFile(builtOrder), updatedOrder);
    await rm(sourceOrder);
    assert.equal((await runBuildCommand([], commandContext)).exitCode, 0);
    await assert.rejects(readFile(builtOrder), { code: "ENOENT" });
});

test("ZIP preserves staged group orders, deterministic output, and package counts", async (context) => {
    const commandContext = await createTemporaryWorkspace(context);
    const paths = createWorkspacePaths(commandContext.repositoryRoot);
    for (const [group, name] of [["document", "create"], ["document", "close"], ["example", "hello_world"]]) {
        const created = await runCreateCommand(createArguments(
            `${group}/${name}`, `photoshop.${group}.${name}`, `${name}.jsx`, name,
        ), commandContext);
        assert.equal(created.exitCode, 0);
    }
    const orderCode = Buffer.from('[\n "close", "create"\n]\n');
    const sourceOrder = join(paths.sourceRoot, "document", "order.json");
    await writeFile(sourceOrder, orderCode);
    await writeFile(join(paths.sourceRoot, "example", "order.json"), '["hello_world"]');
    const validation = await validateWorkspace(paths);
    assert.deepEqual(validation.diagnostics, []);
    const build = await buildPackages(paths, validation.packages, true);
    assert.deepEqual(build.diagnostics, []);
    await writeFile(sourceOrder, '["create", "close"]');
    await mkdir(join(paths.buildRoot, "unused"));
    await writeFile(join(paths.buildRoot, "unused", "order.json"), "[]");
    await writeFile(join(paths.buildRoot, "document", "notes.txt"), "not a distribution artifact");

    const packaged = await packageBuildArtifacts(paths, build.artifacts);
    assert.deepEqual(packaged.diagnostics, []);
    assert.equal(packaged.artifacts.length, 1);
    assert.equal(packaged.artifacts[0].packageCount, 2);
    const archiveCode = await readFile(packaged.artifacts[0].archivePath);
    const archive = unzipSync(archiveCode);
    assert.deepEqual(Object.keys(archive).sort(), [
        "document/close/close.jsx",
        "document/close/package.metadata.json",
        "document/create/create.jsx",
        "document/create/package.metadata.json",
        "document/order.json",
    ]);
    assert.deepEqual(Buffer.from(archive["document/order.json"]), orderCode);
    assert.equal(await readFile(join(paths.buildRoot, "example", "order.json"), "utf8"), '["hello_world"]');
    const repeated = await packageBuildArtifacts(paths, build.artifacts);
    assert.deepEqual(repeated, packaged);
    assert.deepEqual(await readFile(packaged.artifacts[0].archivePath), archiveCode);
});

test("group order read and write errors return diagnostics and preserve previous full outputs", async (context) => {
    const commandContext = await createTemporaryWorkspace(context);
    const paths = createWorkspacePaths(commandContext.repositoryRoot);
    assert.equal((await runCreateCommand(createArguments(), commandContext)).exitCode, 0);
    const sourceOrder = join(paths.sourceRoot, "document", "order.json");
    const builtOrder = join(paths.buildRoot, "document", "order.json");
    const orderCode = Buffer.from('["create"]');
    await writeFile(sourceOrder, orderCode);
    const validation = await validateWorkspace(paths);
    assert.deepEqual(validation.diagnostics, []);
    const build = await buildPackages(paths, validation.packages, true);
    assert.deepEqual(build.diagnostics, []);
    const packaged = await packageBuildArtifacts(paths, build.artifacts);
    assert.deepEqual(packaged.diagnostics, []);
    const archivePath = packaged.artifacts[0].archivePath;
    const archiveCode = await readFile(archivePath);
    const entryCode = await readFile(build.artifacts[0].entryPath);

    await rm(sourceOrder);
    await mkdir(sourceOrder);
    const failedBuild = await runBuildCommand([], commandContext);
    assert.equal(failedBuild.exitCode, 1);
    assert.ok(failedBuild.diagnostics.some((diagnostic) => diagnostic.code === "BUILD_WRITE"));
    assert.deepEqual(await readFile(builtOrder), orderCode);
    assert.deepEqual(await readFile(build.artifacts[0].entryPath), entryCode);

    await rm(builtOrder);
    await mkdir(builtOrder);
    const failedPackage = await packageBuildArtifacts(paths, build.artifacts);
    assert.deepEqual(failedPackage.artifacts, []);
    assert.ok(failedPackage.diagnostics.some((diagnostic) => diagnostic.code === "PACKAGE_READ"));
    assert.deepEqual(await readFile(archivePath), archiveCode);

    await rmdir(sourceOrder);
    await writeFile(sourceOrder, orderCode);
    const failedWrite = await runBuildCommand(["--path", "document/create"], commandContext);
    assert.equal(failedWrite.exitCode, 1);
    assert.ok(failedWrite.diagnostics.some((diagnostic) => diagnostic.code === "BUILD_WRITE"));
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

test("execute accepts exactly one package selector or direct JSX file", async (context) => {
    const commandContext = await createTemporaryWorkspace(context);
    const executed: ExtendScriptExecutionRequest[] = [];
    const executor = async (request: ExtendScriptExecutionRequest) => {
        executed.push(request);
        return { success: true as const, hostVersion: "27.0", result: "ok" };
    };

    assert.equal((await runExecuteCommand([], commandContext, executor)).exitCode, 2);
    assert.equal((await runExecuteCommand([
        "--id", "photoshop.document.create",
        "--file", "probe.jsx",
    ], commandContext, executor)).exitCode, 2);
    assert.equal((await runExecuteCommand([
        "--id", "photoshop.document.create",
        "--path", "document/create",
    ], commandContext, executor)).exitCode, 2);

    const directDirectory = join(commandContext.repositoryRoot, "脚本 folder");
    const directFile = join(directDirectory, "版本 probe.jsx");
    await mkdir(directDirectory, { recursive: true });
    await writeFile(directFile, "app.version;\n", "utf8");

    const direct = await runExecuteCommand(["--file", directFile], commandContext, executor);
    assert.equal(direct.exitCode, 0, JSON.stringify(direct.diagnostics));
    const resolvedDirectFile = await realpath(directFile);
    assert.equal(executed[0]?.filePath, resolvedDirectFile);
    assert.equal(executed[0]?.minimumHostVersion, undefined);
    assert.deepEqual(direct.messages, [
        `Executed ExtendScript file: ${resolvedDirectFile}`,
        "Photoshop version: 27.0",
        "Result: ok",
    ]);

    const wrongType = await runExecuteCommand(["--file", join(directDirectory, "probe.js")], commandContext, executor);
    assert.ok(wrongType.diagnostics.some((diagnostic) => diagnostic.code === "EXECUTE_FILE_TYPE"));
    const missing = await runExecuteCommand(["--file", join(directDirectory, "missing.jsx")], commandContext, executor);
    assert.ok(missing.diagnostics.some((diagnostic) => diagnostic.code === "EXECUTE_FILE_NOT_FOUND"));
});

test("execute resolves only current built package artifacts", async (context) => {
    const commandContext = await createTemporaryWorkspace(context);
    assert.equal((await runCreateCommand(createArguments(), commandContext)).exitCode, 0);

    const unbuilt = await runExecuteCommand(["--path", "document/create"], commandContext, async () => {
        throw new Error("executor must not run for an unbuilt package");
    });
    assert.ok(unbuilt.diagnostics.some((diagnostic) => diagnostic.code === "BUILD_NOT_FOUND"));

    assert.equal((await runBuildCommand(["--path", "document/create"], commandContext)).exitCode, 0);
    const requests: ExtendScriptExecutionRequest[] = [];
    const executor = async (request: ExtendScriptExecutionRequest) => {
        requests.push(request);
        return { success: true as const, hostVersion: "24.1", result: "created" };
    };
    const byPath = await runExecuteCommand(["--path", "document/create"], commandContext, executor);
    assert.equal(byPath.exitCode, 0, JSON.stringify(byPath.diagnostics));
    assert.match(requests[0]?.filePath ?? "", /extend_script[\\/]build[\\/]document[\\/]create[\\/]create\.jsx$/);
    assert.equal(requests[0]?.minimumHostVersion, "24.0");
    assert.equal(requests[0]?.maximumHostVersion, undefined);

    const byId = await runExecuteCommand(["--id", "photoshop.document.create"], commandContext, executor);
    assert.equal(byId.exitCode, 0, JSON.stringify(byId.diagnostics));

    const sourceEntry = join(
        commandContext.repositoryRoot,
        "extend_script",
        "src",
        "document",
        "create",
        "create.jsx",
    );
    await writeFile(sourceEntry, "var sourceChanged = true;\n", "utf8");
    const staleSource = await runExecuteCommand(["--path", "document/create"], commandContext, executor);
    assert.ok(staleSource.diagnostics.some((diagnostic) => diagnostic.code === "BUILD_OUTDATED"));

    assert.equal((await runBuildCommand(["--path", "document/create"], commandContext)).exitCode, 0);
    const sourceMetadata = join(dirname(sourceEntry), "package.metadata.json");
    const metadata = JSON.parse(await readFile(sourceMetadata, "utf8"));
    metadata.description = { "en-US": "Changed after build" };
    await writeFile(sourceMetadata, JSON.stringify(metadata, undefined, 2), "utf8");
    const staleMetadata = await runExecuteCommand(["--path", "document/create"], commandContext, executor);
    assert.ok(staleMetadata.diagnostics.some((diagnostic) => diagnostic.code === "BUILD_OUTDATED"));

    const missingPackage = await runExecuteCommand(["--id", "photoshop.missing"], commandContext, executor);
    assert.ok(missingPackage.diagnostics.some((diagnostic) => diagnostic.code === "PACKAGE_NOT_FOUND"));
});

test("Windows executor encodes PowerShell requests and maps transport responses", async () => {
    const processRequests: ProcessRequest[] = [];
    const filePath = "C:\\工作 folder\\版本.jsx";
    const success = await executeExtendScriptFile({
        filePath,
        minimumHostVersion: "24.0",
        maximumHostVersion: "27.0",
        arguments: { channel: 4 },
    }, {
        platform: "win32",
        runProcess: async (request) => {
            processRequests.push(request);
            return {
                exitCode: 0,
                stdout: JSON.stringify({ success: true, hostVersion: "26.5", result: "完成" }),
                stderr: "",
            };
        },
    });
    assert.deepEqual(success, { success: true, hostVersion: "26.5", result: "完成" });
    assert.equal(processRequests[0]?.command, "powershell.exe");
    assert.deepEqual(processRequests[0]?.args.slice(0, 4), [
        "-NoLogo",
        "-NoProfile",
        "-NonInteractive",
        "-EncodedCommand",
    ]);
    const encodedCommand = processRequests[0]?.args[4] ?? "";
    const decodedCommand = Buffer.from(encodedCommand, "base64").toString("utf16le");
    assert.match(decodedCommand, /New-Object -ComObject "Photoshop\.Application"/);
    assert.match(decodedCommand, /DoJavaScriptFile/);
    assert.match(decodedCommand, /Regex\]::Replace\(\$scriptCode, \$targetPattern, ""\)/);
    assert.match(decodedCommand, /DoJavaScript\(\$bootstrap \+ \$scriptCode\)/);
    assert.equal(processRequests[0]?.env.DCCTOOL_PHOTOSHOP_JSX_PATH, filePath);
    assert.equal(processRequests[0]?.env.DCCTOOL_PHOTOSHOP_MIN_VERSION, "24.0");
    assert.equal(processRequests[0]?.env.DCCTOOL_PHOTOSHOP_MAX_VERSION, "27.0");
    assert.equal(
        Buffer.from(processRequests[0]?.env.DCCTOOL_PHOTOSHOP_ARGUMENTS_BASE64 ?? "", "base64").toString("utf8"),
        "{\"channel\":4}",
    );

    let nonWindowsProcessCalled = false;
    const nonWindows = await executeExtendScriptFile({ filePath }, {
        platform: "darwin",
        runProcess: async () => {
            nonWindowsProcessCalled = true;
            return { exitCode: 0, stdout: "", stderr: "" };
        },
    });
    assert.equal(nonWindows.success, false);
    assert.equal(nonWindowsProcessCalled, false);
    if (!nonWindows.success) {
        assert.equal(nonWindows.code, "EXECUTE_PLATFORM");
    }

    const hostMismatch = await executeExtendScriptFile({ filePath }, {
        platform: "win32",
        runProcess: async () => ({
            exitCode: 1,
            stdout: JSON.stringify({
                success: false,
                code: "HOST_VERSION_MISMATCH",
                message: "version mismatch",
                hostVersion: "23.0",
            }),
            stderr: "",
        }),
    });
    assert.equal(hostMismatch.success, false);
    if (!hostMismatch.success) {
        assert.equal(hostMismatch.code, "HOST_VERSION_MISMATCH");
        assert.equal(hostMismatch.hostVersion, "23.0");
    }

    const missingPowerShell = await executeExtendScriptFile({ filePath }, {
        platform: "win32",
        runProcess: async () => ({
            exitCode: null,
            stdout: "",
            stderr: "",
            errorCode: "ENOENT",
        }),
    });
    assert.equal(missingPowerShell.success, false);
    if (!missingPowerShell.success) {
        assert.equal(missingPowerShell.code, "EXECUTE_TRANSPORT");
    }

    const invalidResponse = await executeExtendScriptFile({ filePath }, {
        platform: "win32",
        runProcess: async () => ({ exitCode: 0, stdout: "not-json", stderr: "" }),
    });
    assert.equal(invalidResponse.success, false);
    if (!invalidResponse.success) {
        assert.equal(invalidResponse.code, "EXECUTE_PROTOCOL");
    }

    const malformedResponse = await executeExtendScriptFile({ filePath }, {
        platform: "win32",
        runProcess: async () => ({
            exitCode: 0,
            stdout: JSON.stringify({ success: true, hostVersion: 26.5, result: {} }),
            stderr: "",
        }),
    });
    assert.equal(malformedResponse.success, false);
    if (!malformedResponse.success) {
        assert.equal(malformedResponse.code, "EXECUTE_PROTOCOL");
    }
});

test("CLI facade reports usage errors and supports an empty workspace", async (context) => {
    const commandContext = await createTemporaryWorkspace(context);
    assert.equal((await runCli(["unknown", "extend_script"], commandContext)).exitCode, 2);
    assert.equal((await runCli(["validate", "uxp-script"], commandContext)).exitCode, 2);
    assert.equal((await runCli(["execute", "extend_script"], commandContext)).exitCode, 2);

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
