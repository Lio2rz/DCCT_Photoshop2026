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
import type { LexiconLanguageTag, RuleHostServices } from "../src/rules/types.ts";

const repositoryRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));

async function createRuleWorkspace(
    packageNames = ["color_mode_check", "ext_is_lowercase", "naming_with_space"],
): Promise<string> {
    const root = await mkdtemp(join(tmpdir(), "dcctool-check-"));
    await cp(join(repositoryRoot, "schemas"), join(root, "schemas"), { recursive: true });
    await cp(
        join(repositoryRoot, "extend_script", "src", "qa", "_shared"),
        join(root, "extend_script", "src", "qa", "_shared"),
        { recursive: true },
    );
    for (const packageName of packageNames) {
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

async function createC09Workspace(languageTag: LexiconLanguageTag = "en-US"): Promise<string> {
    const root = await createRuleWorkspace(["layer_naming_meaning_check"]);
    if (languageTag === "en-US") {
        return root;
    }
    const rulePath = join(root, "extend_script", "src", "qa", "layer_naming_meaning_check", "rule.json");
    const rule = JSON.parse(await readFile(rulePath, "utf8"));
    rule.compatibility.requiredCapabilities[0].languageTag = languageTag;
    await writeFile(rulePath, JSON.stringify(rule, undefined, 2), "utf8");
    const build = await runBuildCommand(["--path", "qa/layer_naming_meaning_check"], { repositoryRoot: root });
    assert.equal(build.exitCode, 0, JSON.stringify(build.diagnostics));
    return root;
}

function collectorFor(request: ExtendScriptExecutionRequest): string {
    const packageName = basename(resolve(request.filePath, ".."));
    if (packageName === "ext_is_lowercase") {
        return JSON.stringify({ actual: { extension: "PNG", fileName: "asset.PNG", stem: "asset" }, evidence: [] });
    }
    if (packageName === "naming_with_space") {
        return JSON.stringify({ actual: { extension: "psd", stem: "asset", fileName: "asset.psd" }, evidence: [] });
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
                mode: 2,
                bitsPerChannel: 8,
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
        mode: 2,
        bitsPerChannel: 8,
    });
    assert.equal(JSON.parse(result.messages[0] ?? "{}").summary.pass, 1);
});

test("C15 rejects parameter ranges and relations before Photoshop execution", async () => {
    const root = await createRuleWorkspace(["color_threshold_value"]);
    let executionCount = 0;
    const executor: ExtendScriptFileExecutor = async () => {
        executionCount += 1;
        throw new Error("invalid parameters must not execute Photoshop");
    };
    async function run(parameters: Record<string, unknown>) {
        const requestPath = join(root, "c15-request.json");
        await writeFile(requestPath, JSON.stringify({
            schemaVersion: 1,
            parameters: { "photoshop.qa.color_threshold_value": parameters },
        }), "utf8");
        return runCheckCommand([
            "--path",
            "qa/color_threshold_value",
            "--request",
            requestPath,
            "--json",
        ], { repositoryRoot: root }, executor);
    }

    const range = await run({ channel: 0, minimum: -1, maximum: 239 });
    assert.equal(JSON.parse(range.messages[0] ?? "{}").results[0].error.code, "RULE_PARAMETER_RANGE");
    const relation = await run({ channel: 0, minimum: 240, maximum: 40 });
    assert.equal(JSON.parse(relation.messages[0] ?? "{}").results[0].error.code, "RULE_PARAMETER_RELATION");
    assert.equal(executionCount, 0);
});

test("configurable QA rules build current manifests and apply defaults and request overrides", async () => {
    const cases = [
        {
            name: "background_exist", defaults: { expected: "yes" }, overrides: { expected: "no" },
            actual: {
                exists: true, name: "Background",
                node: { containerPath: [], objectType: "artLayer", index: 0, name: "Background" },
            },
        },
        {
            name: "alpha_bit_count", defaults: { bitsPerChannel: 8 }, overrides: { bitsPerChannel: 16 },
            actual: {
                bitsPerChannel: 8, channelCount: 1, channelKinds: ["component"], componentChannelCount: 1,
                alphaChannelCount: 0, spotChannelCount: 0, unknownChannelCount: 0, mode: 1,
            },
        },
        {
            name: "resolution_check", defaults: { w: 2048, h: 2048 }, overrides: { w: 1920, h: 1080 },
            actual: { width: 2048, height: 2048 },
        },
        {
            name: "total_layers", defaults: { op: "eq", count: 1 }, overrides: { op: "gte", count: 2 },
            actual: { topLevelCount: 1 },
        },
    ];
    const root = await createRuleWorkspace(cases.map((item) => item.name));
    for (const item of cases) {
        const sourceRule = JSON.parse(await readFile(join(
            root, "extend_script", "src", "qa", item.name, "rule.json",
        ), "utf8"));
        const builtRule = JSON.parse(await readFile(join(
            root, "extend_script", "build", "qa", item.name, "rule.json",
        ), "utf8"));
        assert.deepEqual(builtRule, sourceRule);
        let executionRequest: ExtendScriptExecutionRequest | undefined;
        const evidence = [{ kind: "fact", source: "test", value: item.actual }];
        const executor: ExtendScriptFileExecutor = async (request) => {
            executionRequest = request;
            return {
                success: true, hostVersion: "27.0",
                result: JSON.stringify({ actual: item.actual, evidence }),
            };
        };
        const args = ["--path", `qa/${item.name}`, "--json"];
        const defaults = await runCheckCommand(args, { repositoryRoot: root }, executor);
        assert.equal(defaults.exitCode, 0, JSON.stringify(defaults));
        assert.deepEqual(executionRequest?.arguments, item.defaults);
        const passed = JSON.parse(defaults.messages[0] ?? "{}").results[0];
        assert.equal(passed.status, "pass");
        assert.equal(passed.icon, "right");
        assert.equal(passed.severity, sourceRule.severity);
        assert.deepEqual(passed.actual, item.actual);
        assert.deepEqual(passed.evidence, evidence);

        const requestPath = join(root, "qa-conditions.json");
        await writeFile(requestPath, JSON.stringify({
            schemaVersion: 1, parameters: { [sourceRule.id]: item.overrides },
        }), "utf8");
        const overridden = await runCheckCommand([
            ...args, "--request", requestPath,
        ], { repositoryRoot: root }, executor);
        assert.equal(overridden.exitCode, 1);
        assert.deepEqual(executionRequest?.arguments, item.overrides);
        const failed = JSON.parse(overridden.messages[0] ?? "{}").results[0];
        assert.equal(failed.status, "fail");
        assert.equal(failed.icon, "error");
        assert.equal(failed.severity, sourceRule.severity);
    }
});

test("invalid QA conditions and legacy sizePx are rejected before Photoshop execution", async () => {
    const cases: Array<[string, Record<string, unknown>, string]> = [];
    for (const name of ["background_exist"]) {
        for (const expected of [true, false, "YES", "invalid", 1, null]) {
            cases.push([name, { expected }, typeof expected === "boolean" || expected === null
                ? "CHECK_REQUEST_SCHEMA" : "RULE_PARAMETER_TYPE"]);
        }
    }
    for (const bitsPerChannel of ["8", 2, 8.5, -8, null]) {
        cases.push(["alpha_bit_count", { bitsPerChannel }, bitsPerChannel === null
            ? "CHECK_REQUEST_SCHEMA" : "RULE_PARAMETER_TYPE"]);
    }
    for (const dimension of ["w", "h"]) {
        for (const value of ["2048", 1.5, null]) {
            cases.push(["resolution_check", { [dimension]: value }, value === null
                ? "CHECK_REQUEST_SCHEMA" : "RULE_PARAMETER_TYPE"]);
        }
        for (const value of [0, -1]) {
            cases.push(["resolution_check", { [dimension]: value }, "RULE_PARAMETER_RANGE"]);
        }
    }
    cases.push(["resolution_check", { sizePx: 2048 }, "RULE_PARAMETER_UNKNOWN"]);
    cases.push(["is_tga_rle", { expected: "yes" }, "RULE_PARAMETER_UNKNOWN"]);
    cases.push(["is_tga_rle", { expected: "no" }, "RULE_PARAMETER_UNKNOWN"]);
    for (const count of ["1", 1.5, null]) {
        cases.push(["total_layers", { count }, count === null ? "CHECK_REQUEST_SCHEMA" : "RULE_PARAMETER_TYPE"]);
    }
    cases.push(["total_layers", { count: -1 }, "RULE_PARAMETER_RANGE"]);
    cases.push(["total_layers", { op: "equals" }, "RULE_PARAMETER_TYPE"]);
    const root = await createRuleWorkspace([...new Set(cases.map(([name]) => name))]);
    let executionCount = 0;
    const executor: ExtendScriptFileExecutor = async () => {
        executionCount += 1;
        throw new Error("invalid QA parameters must not execute Photoshop");
    };
    for (const [name, parameters, code] of cases) {
        const requestPath = join(root, "invalid-qa-conditions.json");
        await writeFile(requestPath, JSON.stringify({
            schemaVersion: 1, parameters: { [`photoshop.qa.${name}`]: parameters },
        }), "utf8");
        const result = await runCheckCommand([
            "--path", `qa/${name}`, "--request", requestPath, "--json",
        ], { repositoryRoot: root }, executor);
        assert.equal(result.exitCode, 1);
        if (code === "CHECK_REQUEST_SCHEMA") {
            assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === code));
        } else {
            const batch = JSON.parse(result.messages[0] ?? "{}");
            assert.equal(batch.results?.[0]?.error?.code, code, JSON.stringify({ name, parameters, result }));
        }
    }
    assert.equal(executionCount, 0);
});

test("TGA checks stage the fixed checker contract and preserve read failures", async () => {
    const root = await createRuleWorkspace(["is_tga_rle"]);
    const builtRule = JSON.parse(await readFile(join(
        root, "extend_script", "build", "qa", "is_tga_rle", "rule.json",
    ), "utf8"));
    assert.equal(builtRule.parameters, undefined);
    assert.equal(builtRule.appliesWhen, undefined);
    assert.equal(builtRule.assertion, undefined);
    assert.deepEqual(builtRule.target, { type: "file" });
    for (const [extension, readState, typeCode, status, code] of [
        ["TgA", "ok", 10, "pass", undefined],
        ["tga", "ok", 2, "fail", undefined],
        ["psd", "notApplicable", null, "skip", undefined],
        ["tga", "openError", null, "error", "FILE_OPEN"],
        ["tga", "readError", null, "error", "FILE_READ"],
    ] as const) {
        const actual = { extension, readState, typeCode };
        const executor: ExtendScriptFileExecutor = async (request) => {
            assert.deepEqual(request.arguments, {});
            return { success: true, hostVersion: "27.0", result: JSON.stringify({ actual, evidence: [] }) };
        };
        const result = await runCheckCommand([
            "--path", "qa/is_tga_rle", "--json",
        ], { repositoryRoot: root }, executor);
        assert.equal(result.exitCode, status === "pass" || status === "skip" ? 0 : 1);
        const checked = JSON.parse(result.messages[0] ?? "{}").results[0];
        assert.equal(checked.status, status);
        assert.equal(checked.error?.code, code);
        assert.deepEqual(checked.actual, actual);
        assert.equal(checked.skipReason, status === "skip" ? "notApplicable" : undefined);
    }
});

test("check rejects legacy evidence objects returned by collectors", async () => {
    const root = await createRuleWorkspace(["ext_is_lowercase"]);
    const executor: ExtendScriptFileExecutor = async () => ({
        success: true,
        hostVersion: "27.0",
        result: JSON.stringify({
            actual: { extension: "png", fileName: "asset.png", stem: "asset" },
            evidence: [{ source: "legacy" }],
        }),
    });
    const result = await runCheckCommand([
        "--path",
        "qa/ext_is_lowercase",
        "--json",
    ], { repositoryRoot: root }, executor);
    assert.equal(JSON.parse(result.messages[0] ?? "{}").results[0].error.code, "COLLECTOR_EXECUTION");
});

test("C09 skips before Photoshop execution when no usable lexicon capability is available", async () => {
    const root = await createC09Workspace("zh-TW");
    let executionCount = 0;
    const executor: ExtendScriptFileExecutor = async () => {
        executionCount += 1;
        return { success: true, hostVersion: "27.0", result: JSON.stringify({ actual: [], evidence: [] }) };
    };
    const withoutService = await runCheckCommand([
        "--path",
        "qa/layer_naming_meaning_check",
        "--json",
    ], { repositoryRoot: root }, executor);
    const withoutServiceBatch = JSON.parse(withoutService.messages[0] ?? "{}");
    assert.equal(withoutService.exitCode, 0);
    assert.equal(withoutServiceBatch.results[0].skipReason, "capabilityUnavailable");
    assert.equal(executionCount, 0);

    const unsupportedServices: RuleHostServices = {
        lexicon: {
            supportedLanguageTags: ["ja-JP"],
            async checkNames() {
                throw new Error("must not run");
            },
        },
    };
    const unsupported = await runCheckCommand([
        "--path",
        "qa/layer_naming_meaning_check",
        "--json",
    ], { repositoryRoot: root }, executor, unsupportedServices);
    assert.equal(JSON.parse(unsupported.messages[0] ?? "{}").results[0].skipReason, "capabilityUnavailable");
    assert.equal(executionCount, 0);
});

test("C09 uses the requested lexicon language and falls back to en-US deterministically", async () => {
    const root = await createC09Workspace("zh-CN");
    const collector = JSON.stringify({
        actual: [
            {
                name: "完整名称",
                node: { containerPath: [], objectType: "layerSet", index: 0, name: "完整名称" },
            },
            {
                name: "body_01",
                node: { containerPath: [], objectType: "artLayer", index: 1, name: "body_01" },
            },
        ],
        evidence: [],
    });
    let executionCount = 0;
    const executor: ExtendScriptFileExecutor = async () => {
        executionCount += 1;
        return { success: true, hostVersion: "27.0", result: collector };
    };
    let exactRequestLanguage: LexiconLanguageTag | undefined;
    const exactServices: RuleHostServices = {
        lexicon: {
            supportedLanguageTags: ["zh-CN", "en-US"],
            async checkNames(request) {
                exactRequestLanguage = request.languageTag;
                return {
                    languageTag: request.languageTag,
                    version: "zh-1",
                    results: request.names.map((name) => ({
                        name,
                        meaningful: name !== "body_01",
                        ...(name === "body_01" ? { unknownTerms: ["body"] } : {}),
                    })),
                };
            },
        },
    };
    const exact = await runCheckCommand([
        "--path",
        "qa/layer_naming_meaning_check",
        "--json",
    ], { repositoryRoot: root }, executor, exactServices);
    const exactResult = JSON.parse(exact.messages[0] ?? "{}").results[0];
    assert.equal(exact.exitCode, 1);
    assert.equal(exactRequestLanguage, "zh-CN");
    assert.equal(exactResult.status, "fail");
    assert.equal(exactResult.evidence[0].fallbackUsed, false);

    let fallbackRequestLanguage: LexiconLanguageTag | undefined;
    const fallbackServices: RuleHostServices = {
        lexicon: {
            supportedLanguageTags: ["en-US"],
            async checkNames(request) {
                fallbackRequestLanguage = request.languageTag;
                return {
                    languageTag: request.languageTag,
                    version: "en-1",
                    results: request.names.map((name) => ({ name, meaningful: true })),
                };
            },
        },
    };
    const fallback = await runCheckCommand([
        "--path",
        "qa/layer_naming_meaning_check",
        "--json",
    ], { repositoryRoot: root }, executor, fallbackServices);
    const fallbackResult = JSON.parse(fallback.messages[0] ?? "{}").results[0];
    assert.equal(fallback.exitCode, 0);
    assert.equal(fallbackRequestLanguage, "en-US");
    assert.equal(fallbackResult.status, "pass");
    assert.deepEqual(fallbackResult.evidence[0], {
        kind: "lexicon",
        source: "provider",
        requestedLanguageTag: "zh-CN",
        languageTag: "en-US",
        fallbackUsed: true,
        version: "en-1",
        checkedNameCount: 2,
        unknownTerms: [],
    });
    assert.equal(executionCount, 2);
});

test("C09 Manifest accepts four canonical language tags and rejects ambiguous capability declarations", async () => {
    const root = await createC09Workspace();
    const rulePath = join(root, "extend_script", "src", "qa", "layer_naming_meaning_check", "rule.json");
    const baseRule = JSON.parse(await readFile(rulePath, "utf8"));
    for (const languageTag of ["en-US", "zh-CN", "zh-TW", "ja-JP"]) {
        const candidate = structuredClone(baseRule);
        candidate.compatibility.requiredCapabilities[0].languageTag = languageTag;
        await writeFile(rulePath, JSON.stringify(candidate), "utf8");
        const valid = await runValidateCommand(["--path", "qa/layer_naming_meaning_check"], {
            repositoryRoot: root,
        });
        assert.equal(valid.exitCode, 0, `${languageTag}: ${JSON.stringify(valid.diagnostics)}`);
    }

    const defaultCandidate = structuredClone(baseRule);
    delete defaultCandidate.compatibility.requiredCapabilities[0].languageTag;
    await writeFile(rulePath, JSON.stringify(defaultCandidate), "utf8");
    const validDefault = await runValidateCommand(["--path", "qa/layer_naming_meaning_check"], {
        repositoryRoot: root,
    });
    assert.equal(validDefault.exitCode, 0, JSON.stringify(validDefault.diagnostics));

    for (const invalidRequirement of [
        [{ type: "lexicon", languageTag: "fr-FR" }],
        [{ type: "lexicon", languageTag: "en_US" }],
        [{ type: "lexicon", languageTag: "en-us" }],
        ["lexicon.en-US"],
        [
            { type: "lexicon", languageTag: "en-US" },
            { type: "lexicon", languageTag: "zh-CN" },
        ],
    ]) {
        const candidate = structuredClone(baseRule);
        candidate.compatibility.requiredCapabilities = invalidRequirement;
        await writeFile(rulePath, JSON.stringify(candidate), "utf8");
        const invalid = await runValidateCommand(["--path", "qa/layer_naming_meaning_check"], {
            repositoryRoot: root,
        });
        assert.ok(invalid.diagnostics.some((diagnostic) => diagnostic.code === "RULE_SCHEMA"));
    }

    const missing = structuredClone(baseRule);
    delete missing.compatibility.requiredCapabilities;
    await writeFile(rulePath, JSON.stringify(missing), "utf8");
    const missingResult = await runValidateCommand(["--path", "qa/layer_naming_meaning_check"], {
        repositoryRoot: root,
    });
    assert.ok(missingResult.diagnostics.some((diagnostic) => diagnostic.code === "RULE_CAPABILITY_REQUIRED"));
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
    defaultRule.parameters.mode.default = 99;
    await writeFile(defaultPath, JSON.stringify(defaultRule), "utf8");
    const invalidDefault = await runValidateCommand(["--path", "qa/color_mode_check"], {
        repositoryRoot: defaultRoot,
    });
    assert.ok(invalidDefault.diagnostics.some((diagnostic) => diagnostic.code === "RULE_PARAMETER_DEFAULT"));

    const legacyRoot = await createRuleWorkspace(["ps_version"]);
    const legacyPath = join(legacyRoot, "extend_script", "src", "qa", "ps_version", "rule.json");
    const legacyRule = JSON.parse(await readFile(legacyPath, "utf8"));
    legacyRule.parameters.targetMajorVersion.options = "CS6|CC2026";
    await writeFile(legacyPath, JSON.stringify(legacyRule), "utf8");
    const legacy = await runValidateCommand(["--path", "qa/ps_version"], { repositoryRoot: legacyRoot });
    assert.ok(legacy.diagnostics.some((diagnostic) => diagnostic.code === "RULE_SCHEMA"));

    const relationRoot = await createRuleWorkspace(["color_threshold_value"]);
    const relationPath = join(
        relationRoot,
        "extend_script",
        "src",
        "qa",
        "color_threshold_value",
        "rule.json",
    );
    const relationRule = JSON.parse(await readFile(relationPath, "utf8"));
    relationRule.parameterRelations[0].left = "missing";
    await writeFile(relationPath, JSON.stringify(relationRule), "utf8");
    const invalidRelation = await runValidateCommand(["--path", "qa/color_threshold_value"], {
        repositoryRoot: relationRoot,
    });
    assert.ok(invalidRelation.diagnostics.some((diagnostic) => diagnostic.code === "RULE_PARAMETER_RELATION"));
});
