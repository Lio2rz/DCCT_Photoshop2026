import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { runBuildCommand } from "../src/commands/build.ts";
import { runCheckCommand } from "../src/commands/check.ts";
import { runPackageCommand } from "../src/commands/package.ts";
import { runValidateCommand } from "../src/commands/validate.ts";
import type {
    ExtendScriptExecutionRequest,
    ExtendScriptFileExecutor,
} from "../src/extendscript/executor.ts";

const repositoryRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));

async function createRuleWorkspace(): Promise<string> {
    const root = await mkdtemp(join(tmpdir(), "dcctool-check-"));
    await cp(join(repositoryRoot, "schemas"), join(root, "schemas"), { recursive: true });
    await cp(
        join(repositoryRoot, "extend_script", "src", "qa", "_shared"),
        join(root, "extend_script", "src", "qa", "_shared"),
        { recursive: true },
    );
    for (const packageName of ["color_mode_check", "ext_is_lowercase", "naming_with_space"]) {
        await cp(
            join(repositoryRoot, "extend_script", "src", "qa", packageName),
            join(root, "extend_script", "src", "qa", packageName),
            { recursive: true },
        );
    }
    const build = await runBuildCommand([], { repositoryRoot: root });
    assert.equal(build.exitCode, 0, JSON.stringify(build.diagnostics));
    return root;
}

function collectorFor(request: ExtendScriptExecutionRequest): string {
    const packageName = basename(resolve(request.filePath, ".."));
    if (packageName === "ext_is_lowercase") {
        return JSON.stringify({ actual: { extension: "PNG", fileName: "asset.PNG" }, evidence: [] });
    }
    if (packageName === "naming_with_space") {
        return JSON.stringify({ actual: { stem: "asset", fileName: "asset.psd" }, evidence: [] });
    }
    return JSON.stringify({ actual: { mode: 2, bitsPerChannel: 8 }, evidence: [] });
}

test("check runs rules in stable order, continues after fail, and aggregates status", async () => {
    const root = await createRuleWorkspace();
    const requests: ExtendScriptExecutionRequest[] = [];
    const executor: ExtendScriptFileExecutor = async (request) => {
        requests.push(request);
        return { success: true, hostVersion: "27.0", result: collectorFor(request) };
    };
    const result = await runCheckCommand(["--json"], { repositoryRoot: root }, executor);
    assert.equal(result.exitCode, 1);
    assert.equal(requests.length, 2, "missing C04 parameters must be rejected before host execution");
    const batch = JSON.parse(result.messages[0] ?? "{}") as {
        results: Array<{ ruleId: string; status: string }>;
        summary: Record<string, number>;
    };
    assert.deepEqual(batch.results.map((item) => item.ruleId), [
        "photoshop.qa.color_mode_check",
        "photoshop.qa.ext_is_lowercase",
        "photoshop.qa.naming_with_space",
    ]);
    assert.deepEqual(batch.summary, { pass: 1, fail: 1, skip: 0, error: 1 });
});

test("check injects resolved parameters into DoJavaScript execution", async () => {
    const root = await createRuleWorkspace();
    const requestPath = join(root, "request.json");
    await writeFile(requestPath, JSON.stringify({
        schemaVersion: 1,
        parameters: {
            "photoshop.qa.color_mode_check": {
                colorModeCheck_mode_option: 1,
                colorModeCheck_channel_option: 0,
            },
        },
    }), "utf8");
    let executionRequest: ExtendScriptExecutionRequest | undefined;
    const executor: ExtendScriptFileExecutor = async (request) => {
        executionRequest = request;
        return { success: true, hostVersion: "27.0", result: collectorFor(request) };
    };
    const result = await runCheckCommand([
        "--path",
        "qa/color_mode_check",
        "--request",
        requestPath,
        "--json",
    ], { repositoryRoot: root }, executor);
    assert.equal(result.exitCode, 0);
    assert.deepEqual(executionRequest?.arguments, {
        colorModeCheck_mode_option: 1,
        colorModeCheck_channel_option: 0,
    });
    assert.equal(JSON.parse(result.messages[0] ?? "{}").summary.pass, 1);
});

test("check selector errors use CLI exit code 2", async () => {
    const result = await runCheckCommand([
        "--id",
        "photoshop.qa.ext_is_lowercase",
        "--path",
        "qa/ext_is_lowercase",
    ], { repositoryRoot });
    assert.equal(result.exitCode, 2);
});

test("build and ZIP preserve rule.json as a first-class artifact", async () => {
    const root = await createRuleWorkspace();
    const builtRulePath = join(root, "extend_script", "build", "qa", "ext_is_lowercase", "rule.json");
    const builtMetadataPath = join(
        root,
        "extend_script",
        "build",
        "qa",
        "ext_is_lowercase",
        "package.metadata.json",
    );
    assert.equal(JSON.parse(await readFile(builtRulePath, "utf8")).id, "photoshop.qa.ext_is_lowercase");
    assert.equal(JSON.parse(await readFile(builtMetadataPath, "utf8")).category, "File");
    const packaged = await runPackageCommand([], { repositoryRoot: root });
    assert.equal(packaged.exitCode, 0, JSON.stringify(packaged.diagnostics));
    const archive = unzipSync(new Uint8Array(await readFile(
        join(root, "extend_script", "dist", "extend_script.zip"),
    )));
    const archivedRule = archive["qa/ext_is_lowercase/rule.json"];
    const archivedMetadata = archive["qa/ext_is_lowercase/package.metadata.json"];
    assert.ok(archivedRule);
    assert.ok(archivedMetadata);
    assert.equal(JSON.parse(strFromU8(archivedRule)).id, "photoshop.qa.ext_is_lowercase");
    assert.equal(JSON.parse(strFromU8(archivedMetadata)).category, "File");
});

test("validator rejects invalid Rule Package metadata and manifests", async () => {
    const categoryRoot = await createRuleWorkspace();
    const categoryPath = join(
        categoryRoot,
        "extend_script",
        "src",
        "qa",
        "ext_is_lowercase",
        "package.metadata.json",
    );
    const categoryMetadata = JSON.parse(await readFile(categoryPath, "utf8"));
    delete categoryMetadata.category;
    await writeFile(categoryPath, JSON.stringify(categoryMetadata), "utf8");
    const missingCategory = await runValidateCommand(["--path", "qa/ext_is_lowercase"], {
        repositoryRoot: categoryRoot,
    });
    assert.ok(missingCategory.diagnostics.some((diagnostic) => diagnostic.code === "RULE_CATEGORY_METADATA"));

    const mismatchRoot = await createRuleWorkspace();
    const mismatchPath = join(mismatchRoot, "extend_script", "src", "qa", "ext_is_lowercase", "rule.json");
    const mismatchRule = JSON.parse(await readFile(mismatchPath, "utf8"));
    mismatchRule.id = "photoshop.qa.different_rule";
    await writeFile(mismatchPath, JSON.stringify(mismatchRule), "utf8");
    const mismatch = await runValidateCommand(["--path", "qa/ext_is_lowercase"], {
        repositoryRoot: mismatchRoot,
    });
    assert.ok(mismatch.diagnostics.some((diagnostic) => diagnostic.code === "RULE_ID_MISMATCH"));

    const unknownRoot = await createRuleWorkspace();
    const unknownPath = join(unknownRoot, "extend_script", "src", "qa", "ext_is_lowercase", "rule.json");
    const unknownRule = JSON.parse(await readFile(unknownPath, "utf8"));
    unknownRule.checker = "photoshop.qa.unknownChecker";
    await writeFile(unknownPath, JSON.stringify(unknownRule), "utf8");
    const unknown = await runValidateCommand(["--path", "qa/ext_is_lowercase"], {
        repositoryRoot: unknownRoot,
    });
    assert.ok(unknown.diagnostics.some((diagnostic) => diagnostic.code === "CHECKER_NOT_FOUND"));

    const duplicateRoot = await createRuleWorkspace();
    const duplicatePath = join(duplicateRoot, "extend_script", "src", "qa", "naming_with_space", "rule.json");
    const duplicateRule = JSON.parse(await readFile(duplicatePath, "utf8"));
    duplicateRule.id = "photoshop.qa.ext_is_lowercase";
    await writeFile(duplicatePath, JSON.stringify(duplicateRule), "utf8");
    const duplicateMetadataPath = join(
        duplicateRoot,
        "extend_script",
        "src",
        "qa",
        "naming_with_space",
        "package.metadata.json",
    );
    const duplicateMetadata = JSON.parse(await readFile(duplicateMetadataPath, "utf8"));
    duplicateMetadata.id = "photoshop.qa.ext_is_lowercase";
    await writeFile(duplicateMetadataPath, JSON.stringify(duplicateMetadata), "utf8");
    const duplicate = await runValidateCommand([], { repositoryRoot: duplicateRoot });
    assert.ok(duplicate.diagnostics.some((diagnostic) => diagnostic.code === "DUPLICATE_RULE_ID"));

    const defaultRoot = await createRuleWorkspace();
    const defaultPath = join(defaultRoot, "extend_script", "src", "qa", "color_mode_check", "rule.json");
    const defaultRule = JSON.parse(await readFile(defaultPath, "utf8"));
    defaultRule.parameters.colorModeCheck_mode_option.default = 99;
    await writeFile(defaultPath, JSON.stringify(defaultRule), "utf8");
    const invalidDefault = await runValidateCommand(["--path", "qa/color_mode_check"], {
        repositoryRoot: defaultRoot,
    });
    assert.ok(invalidDefault.diagnostics.some((diagnostic) => diagnostic.code === "RULE_PARAMETER_DEFAULT"));
});
