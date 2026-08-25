import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { evaluateRule, resolveRuleParameters } from "../src/rules/checkers.ts";
import type {
    LexiconCheckResponse,
    LexiconLanguageTag,
    LexiconService,
    RuleManifest,
    RuleParameterDefinition,
} from "../src/rules/types.ts";

function manifest(
    checker: string,
    parameters?: Record<string, RuleParameterDefinition>,
): RuleManifest {
    return {
        schemaVersion: 1,
        id: `photoshop.test.${checker.replace(/[^A-Za-z0-9]/g, "_").toLocaleLowerCase("en-US")}`,
        severity: "Error",
        checker,
        ...(parameters === undefined ? {} : { parameters }),
    };
}

function evaluate(
    checker: string,
    actual: unknown,
    parameters?: Record<string, RuleParameterDefinition>,
    overrides?: Record<string, unknown>,
) {
    return evaluateRule({
        manifest: manifest(checker, parameters),
        collector: { actual, evidence: [{ source: "test" }] },
        parameterOverrides: overrides,
    });
}

function histogram(entries: Record<number, number> = {}): number[] {
    const values = new Array<number>(256).fill(0);
    for (const [index, value] of Object.entries(entries)) {
        values[Number(index)] = value;
    }
    return values;
}

function layerNamingMeaningManifest(languageTag?: LexiconLanguageTag): RuleManifest {
    const value = manifest("photoshop.qa.layerNamingMeaningCheck");
    value.compatibility = {
        requiredCapabilities: [{
            type: "lexicon",
            ...(languageTag === undefined ? {} : { languageTag }),
        }],
    };
    return value;
}

const node = { containerPath: [], objectType: "artLayer", index: 0, name: "Layer" };
const checkerSourcePath = fileURLToPath(new URL("../src/rules/checkers.ts", import.meta.url));

test("checker source contains only ASCII protocol and English presentation text", async () => {
    assert.doesNotMatch(await readFile(checkerSourcePath, "utf8"), /[^\x00-\x7F]/);
});

test("C01-C07 evaluators emit English messages and preserve basic COM values", async () => {
    assert.equal((await evaluate("photoshop.qa.extIsLowercase", { extension: "png" })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.extIsLowercase", { extension: "PNG" })).status, "fail");

    const versionParameters = {
        psVersion_option: {
            type: "select",
            options: "CC2026|CC2025|CC2024|CC2023|CC2022|CC2021|CC2020|CS6",
            default: 0,
        },
    } as const;
    const versionPairs = [
        ["27.0.0", 27],
        ["26.0.0", 26],
        ["25.0.0", 25],
        ["24.0.0", 24],
        ["23.0.0", 23],
        ["22.0.0", 22],
        ["21.0.0", 21],
        ["13.0.0", 13],
    ] as const;
    for (let index = 0; index < versionPairs.length; index += 1) {
        assert.equal((await evaluate("photoshop.qa.psVersion", {
            version: versionPairs[index][0],
            majorVersion: versionPairs[index][1],
        }, versionParameters, { psVersion_option: index })).status, "pass");
    }
    assert.equal((await evaluate("photoshop.qa.psVersion", {
        version: "27.0.0",
        majorVersion: 27,
    }, versionParameters)).status, "pass");
    assert.equal((await evaluate("photoshop.qa.psVersion", {
        version: "13.0.0",
        majorVersion: 13,
    }, versionParameters)).status, "fail");
    assert.equal((await evaluate("photoshop.qa.psVersion", {
        version: "27.0.0",
        majorVersion: 27,
    }, {
        psVersion_option: { type: "select", options: "Unknown", default: 0 },
    })).status, "fail");
    const reorderedVersionParameters = {
        psVersion_option: { type: "select", options: "CS6|CC2026", default: 0 },
    } as const;
    assert.equal((await evaluate("photoshop.qa.psVersion", {
        version: "13.0.0",
        majorVersion: 13,
    }, reorderedVersionParameters)).status, "pass");
    assert.equal((await evaluate("photoshop.qa.psVersion", {
        version: "27.0.0",
        majorVersion: 27,
    }, reorderedVersionParameters, { psVersion_option: 1 })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.psVersion", {
        version: "27.0.0",
        majorVersion: 27,
    }, versionParameters, { psVersion_option: 8 })).status, "error");

    const resolutionParameters = {
        resolutionCheck_int: { type: "number", default: 2048 },
    } as const;
    assert.equal((await evaluate("photoshop.qa.resolutionCheck", {
        width: 2048,
        height: 2048,
    }, resolutionParameters)).res_des, "The dimensions are correct.");
    assert.equal((await evaluate("photoshop.qa.resolutionCheck", {
        width: 2048,
        height: 2047,
    }, resolutionParameters)).status, "fail");

    const colorParameters = {
        colorModeCheck_mode_option: {
            type: "select",
            options: "Grayscale|RGB|CMYK|Lab|Bitmap|IndexedColor|MultiChannel|Duotone",
            required: true,
        },
        colorModeCheck_channel_option: { type: "select", options: "8 bit|16 bit|32 bit|1 bit", required: true },
    } as const;
    assert.equal((await evaluate("photoshop.qa.colorModeCheck", {
        mode: 2,
        bitsPerChannel: 8,
    }, colorParameters, {
        colorModeCheck_mode_option: 1,
        colorModeCheck_channel_option: 0,
    })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.colorModeCheck", {
        mode: 3,
        bitsPerChannel: 8,
    }, colorParameters, {
        colorModeCheck_mode_option: 1,
        colorModeCheck_channel_option: 0,
    })).res_des, "The color mode is incorrect, but the bit depth is correct.");
    assert.equal((await evaluate("photoshop.qa.colorModeCheck", {
        mode: 5,
        bitsPerChannel: 1,
    }, colorParameters, {
        colorModeCheck_mode_option: 4,
        colorModeCheck_channel_option: 3,
    })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.colorModeCheck", {
        mode: 5,
        bitsPerChannel: 1,
    }, colorParameters, {
        colorModeCheck_mode_option: 4,
        colorModeCheck_channel_option: 0,
    })).res_des, "The color mode is correct, but the bit depth is incorrect.");
    assert.equal((await evaluate("photoshop.qa.colorModeCheck", {
        mode: 2,
        bitsPerChannel: 8,
    }, colorParameters)).error?.code, "RULE_PARAMETER_REQUIRED");

    const alpha = await evaluate("photoshop.qa.alphaBitCount", {
        alphaChannelCount: 1,
        bitsPerChannel: 8,
        channelCount: 4,
        componentChannelCount: 3,
        spotChannelCount: 0,
        unknownChannelCount: 0,
    });
    assert.equal(alpha.res_des, "Alpha channels: 1; 32 bits/pixel.");
    assert.equal(alpha.icon, "info");
    assert.equal((await evaluate("photoshop.qa.alphaBitCount", {
        alphaChannelCount: 0,
        bitsPerChannel: 8,
        channelCount: 4,
        componentChannelCount: 4,
        spotChannelCount: 0,
        unknownChannelCount: 0,
    })).res_des, "No alpha channels; 32 bits/pixel.");
    assert.equal((await evaluate("photoshop.qa.alphaBitCount", {
        alphaChannelCount: 0,
        bitsPerChannel: 8,
        channelCount: 5,
        componentChannelCount: 4,
        spotChannelCount: 1,
        unknownChannelCount: 0,
    })).res_des, "No alpha channels; spot channels: 1; 40 bits/pixel.");

    assert.equal((await evaluate("photoshop.qa.backgroundExist", {
        exists: true,
        name: "Background",
        node,
    })).status, "pass");
    const localizedBackground = await evaluate("photoshop.qa.backgroundExist", {
        exists: true,
        name: "背景",
        node,
    });
    assert.equal(localizedBackground.status, "pass");
    assert.equal(localizedBackground.node, undefined);
    assert.equal((await evaluate("photoshop.qa.backgroundExist", {
        exists: false,
        name: null,
        node: null,
    })).status, "fail");
    assert.equal(
        (await evaluate("photoshop.qa.totalLayers", { topLevelCount: 7 })).res_des,
        "Top-level layers and groups: 7.",
    );
});

test("C08-C14 evaluators keep T1 node order and D4 independent duplicate sets", async () => {
    const validNames = [{ name: "body_01", node }];
    const invalidNames = [
        { name: "good", node: { ...node, index: 0 } },
        { name: "中文", node: { ...node, index: 1 } },
    ];
    assert.equal((await evaluate("photoshop.qa.layerNamingCheck", validNames)).status, "pass");
    const naming = await evaluate("photoshop.qa.layerNamingCheck", invalidNames);
    assert.equal(naming.edit_des, "Names: 中文");
    assert.deepEqual(naming.node, [{ ...node, index: 1 }]);

    const independentNames = await evaluate("photoshop.qa.layerNameingCopyCheck", {
        containers: [{
            containerPath: [],
            artLayers: [
                { name: "abc", node: { ...node, index: 0 } },
                { name: "abc copyy", node: { ...node, index: 1 } },
            ],
            layerSets: [{ name: "abc", node: { ...node, objectType: "layerSet" } }],
        }],
    });
    assert.equal(independentNames.status, "pass");

    const emptyLayers = await evaluate("photoshop.qa.hasEmptyLayer", {
        layers: [{ name: "empty", node, bounds: [0, 0, 0, 10] }],
    });
    assert.equal(emptyLayers.status, "fail");
    assert.deepEqual(emptyLayers.node, [node]);
    assert.equal((await evaluate("photoshop.qa.hasEmptyLayer", {
        layers: [{ name: "off-canvas", node, bounds: [-10, 0, 0, 10] }],
    })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.hasEmptyLayer", {
        layers: [{ name: "zero-width", node, bounds: [5, 5, 5, 10] }],
    })).status, "fail");
    assert.equal((await evaluate("photoshop.qa.hasEmptyLayer", {
        layers: [{ name: "zero-height", node, bounds: [5, 5, 10, 5] }],
    })).status, "fail");
    assert.equal((await evaluate("photoshop.qa.hasEmptyLayer", {
        layers: [{ name: "inverted", node, bounds: [10, 5, 5, 10] }],
    })).status, "fail");
    assert.equal((await evaluate("photoshop.qa.hasHiddenLayer", {
        layers: [{ name: "hidden", node, visible: false }],
    })).status, "fail");
    assert.equal((await evaluate("photoshop.qa.hasOverSizeLayer", {
        width: 100,
        height: 100,
        layers: [{ name: "same", node, bounds: [-10, 0, 90, 100] }],
    })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.hasOverSizeLayer", {
        width: 100,
        height: 100,
        layers: [{ name: "wide", node, bounds: [-10, 0, 91, 100] }],
    })).status, "fail");
    assert.equal((await evaluate("photoshop.qa.zeroFillOpacityLayer", {
        layers: [{ name: "clear", node, objectType: "artLayer", opacity: 100, fillOpacity: 0 }],
    })).status, "fail");
    assert.equal((await evaluate("photoshop.qa.zeroFillOpacityLayer", {
        layers: [{ name: "group", node, objectType: "layerSet", opacity: 0, fillOpacity: null }],
    })).status, "fail");
});

test("C10 matches complete Photoshop copy suffixes within independent name sets", async () => {
    const unrelated = await evaluate("photoshop.qa.layerNameingCopyCheck", {
        containers: [
            {
                containerPath: [],
                artLayers: [
                    { name: "body", node: { ...node, index: 0 } },
                    { name: "bod", node: { ...node, index: 1 } },
                    { name: "copy", node: { ...node, index: 2 } },
                    { name: "", node: { ...node, index: 3 } },
                    { name: "abc", node: { ...node, index: 4 } },
                    { name: "abc copyy", node: { ...node, index: 5 } },
                    { name: "solo copy", node: { ...node, index: 6 } },
                ],
                layerSets: [{ name: "body", node: { ...node, objectType: "layerSet" } }],
            },
            {
                containerPath: [0],
                artLayers: [{ name: "body", node: { ...node, containerPath: [0], index: 0 } }],
                layerSets: [],
            },
        ],
    });
    assert.equal(unrelated.status, "pass");

    const duplicate = await evaluate("photoshop.qa.layerNameingCopyCheck", {
        containers: [
            {
                containerPath: [],
                artLayers: [
                    { name: "body", node: { ...node, index: 0 } },
                    { name: "body copy", node: { ...node, index: 1 } },
                    { name: "body copy 2", node: { ...node, index: 2 } },
                    { name: "tone", node: { ...node, index: 3 } },
                    { name: "tone \u526f\u672c", node: { ...node, index: 4 } },
                    { name: "color", node: { ...node, index: 5 } },
                    { name: "color \u62f7\u8d1d 2", node: { ...node, index: 6 } },
                    { name: "beta copy", node: { ...node, index: 7 } },
                    { name: "beta copy \u62f7\u8d1d", node: { ...node, index: 8 } },
                ],
                layerSets: [
                    { name: "body", node: { ...node, objectType: "layerSet", index: 0 } },
                    { name: "body copy", node: { ...node, objectType: "layerSet", index: 1 } },
                ],
            },
            {
                containerPath: [0],
                artLayers: [
                    { name: "body", node: { ...node, containerPath: [0], index: 0 } },
                    { name: "body", node: { ...node, containerPath: [0], index: 1 } },
                ],
                layerSets: [],
            },
        ],
    });
    assert.equal(duplicate.status, "fail");
    assert.equal(
        duplicate.edit_des,
        "Names: body copy,body copy 2,tone \u526f\u672c,color \u62f7\u8d1d 2,beta copy \u62f7\u8d1d,body copy,body",
    );
    assert.deepEqual(duplicate.node, [
        { ...node, index: 1 },
        { ...node, index: 2 },
        { ...node, index: 4 },
        { ...node, index: 6 },
        { ...node, index: 8 },
        { ...node, objectType: "layerSet", index: 1 },
        { ...node, containerPath: [0], index: 1 },
    ]);
});

test("C09 sends complete unique names and maps normalized lexicon results to every matching node", async () => {
    const requests: Array<{ languageTag: LexiconLanguageTag; names: readonly string[] }> = [];
    const service: LexiconService = {
        supportedLanguageTags: ["en-US"],
        async checkNames(request) {
            requests.push(request);
            return {
                languageTag: request.languageTag,
                version: " lexicon-1 ",
                results: [...request.names].reverse().map((name) => ({
                    name,
                    meaningful: name !== "body_01",
                    ...(name === "body_01" ? { unknownTerms: ["unknown", " term ", "unknown"] } : {}),
                })),
            };
        },
    };
    const firstNode = { ...node, index: 1, name: "body_01" };
    const secondNode = { ...node, index: 2, name: "body_01" };
    const actual = [
        { name: "中文/名称", node: { ...node, index: 0, name: "中文/名称" } },
        { name: "body_01", node: firstNode },
        { name: "body_01", node: secondNode },
        { name: "Body 01", node: { ...node, index: 3, name: "Body 01" } },
    ];
    const input = {
        manifest: layerNamingMeaningManifest(),
        collector: { actual, evidence: [{ source: "test" }] },
        hostServices: { lexicon: service },
    };
    const checked = await evaluateRule(input);
    assert.deepEqual(requests[0], {
        languageTag: "en-US",
        names: ["Body 01", "body_01", "中文/名称"],
    });
    assert.equal(checked.status, "fail");
    assert.equal(checked.icon, "warn");
    assert.equal(checked.edit_des, "Names: body_01,body_01");
    assert.deepEqual(checked.node, [firstNode, secondNode]);
    assert.deepEqual(checked.evidence[1], {
        source: "lexicon",
        requestedLanguageTag: "en-US",
        languageTag: "en-US",
        fallbackUsed: false,
        version: "lexicon-1",
        checkedNameCount: 3,
        unknownTerms: ["term", "unknown"],
    });
    assert.equal(JSON.stringify(await evaluateRule(input)), JSON.stringify(checked));
});

test("C09 supports language fallback, pass, capability skip, and provider contract errors", async () => {
    let requestedLanguage: LexiconLanguageTag | undefined;
    const fallbackService: LexiconService = {
        supportedLanguageTags: ["en-US"],
        async checkNames(request) {
            requestedLanguage = request.languageTag;
            return {
                languageTag: request.languageTag,
                version: "1",
                results: request.names.map((name) => ({ name, meaningful: true })),
            };
        },
    };
    const fallback = await evaluateRule({
        manifest: layerNamingMeaningManifest("zh-CN"),
        collector: { actual: [{ name: "完整名称", node }], evidence: [] },
        hostServices: { lexicon: fallbackService },
    });
    assert.equal(fallback.status, "pass");
    assert.equal(requestedLanguage, "en-US");
    assert.deepEqual(fallback.evidence[0], {
        source: "lexicon",
        requestedLanguageTag: "zh-CN",
        languageTag: "en-US",
        fallbackUsed: true,
        version: "1",
        checkedNameCount: 1,
        unknownTerms: [],
    });

    const unavailable = await evaluateRule({
        manifest: layerNamingMeaningManifest("zh-TW"),
        collector: { actual: [], evidence: [] },
        hostServices: {
            lexicon: {
                supportedLanguageTags: ["ja-JP"],
                async checkNames() {
                    throw new Error("must not run");
                },
            },
        },
    });
    assert.equal(unavailable.status, "skip");
    assert.equal(unavailable.skipReason, "capabilityUnavailable");

    const invalidCases: Array<{ names: string[]; response: LexiconCheckResponse }> = [
        {
            names: ["name"],
            response: { languageTag: "ja-JP", version: "1", results: [{ name: "name", meaningful: true }] },
        },
        {
            names: ["name"],
            response: { languageTag: "en-US", version: " ", results: [{ name: "name", meaningful: true }] },
        },
        {
            names: ["name"],
            response: { languageTag: "en-US", version: "1", results: [] },
        },
        {
            names: ["name"],
            response: {
                languageTag: "en-US",
                version: "1",
                results: [
                    { name: "name", meaningful: true },
                    { name: "extra", meaningful: true },
                ],
            },
        },
        {
            names: ["name", "other"],
            response: {
                languageTag: "en-US",
                version: "1",
                results: [
                    { name: "name", meaningful: true },
                    { name: "name", meaningful: false },
                ],
            },
        },
        {
            names: ["name"],
            response: {
                languageTag: "en-US",
                version: "1",
                results: [{ name: "name", meaningful: false, unknownTerms: [" "] }],
            },
        },
    ];
    for (const invalidCase of invalidCases) {
        const failed = await evaluateRule({
            manifest: layerNamingMeaningManifest(),
            collector: {
                actual: invalidCase.names.map((name) => ({ name, node })),
                evidence: [],
            },
            hostServices: {
                lexicon: {
                    supportedLanguageTags: ["en-US"],
                    async checkNames() {
                        return invalidCase.response;
                    },
                },
            },
        });
        assert.equal(failed.error?.code, "LEXICON_LOOKUP_FAILED");
    }
    const thrown = await evaluateRule({
        manifest: layerNamingMeaningManifest(),
        collector: { actual: [{ name: "name", node }], evidence: [] },
        hostServices: {
            lexicon: {
                supportedLanguageTags: ["en-US"],
                async checkNames() {
                    throw new Error("offline");
                },
            },
        },
    });
    assert.equal(thrown.error?.code, "LEXICON_LOOKUP_FAILED");
});

test("C15 threshold evaluator includes bin zero and handles natural empty boundaries", async () => {
    const parameters = {
        channel: { type: "select", options: "RGB|R|G|B|Saturation|Brightness", required: true },
        colorThresholdValue_min: { type: "integer", default: 40 },
        colorThresholdValue_max: { type: "integer", default: 239 },
    } as const;
    const overrides = { channel: 0 };
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        mode: 2,
        readState: "ok",
        histograms: [histogram({ 0: 1 }), histogram(), histogram()],
    }, parameters, overrides)).status, "fail");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        mode: 2,
        readState: "ok",
        histograms: [histogram({ 0: 1, 255: 1 })],
    }, parameters, { channel: 1, colorThresholdValue_min: 0, colorThresholdValue_max: 255 })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        mode: 1,
        readState: "notRgb",
        histograms: [],
    }, parameters, overrides)).error?.code, "DOCUMENT_NOT_RGB");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        mode: 2,
        readState: "noReadableLayer",
        histograms: [],
    }, parameters, overrides)).error?.code, "HISTOGRAM_UNAVAILABLE");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        mode: 2,
        readState: "hsbUnavailable",
        histograms: [],
    }, parameters, { channel: 4 })).error?.code, "HSB_UNAVAILABLE");
});

test("C16-C19 evaluators cover TGA regex, grayscale, transparency, and ASCII spaces", async () => {
    const notTga = await evaluate("photoshop.qa.isTgaRLE", {
        extension: "png",
        readState: "notApplicable",
        typeCode: null,
    });
    assert.equal(notTga.status, "skip");
    assert.equal(notTga.skipReason, "notApplicable");
    const pipeExtension = await evaluate("photoshop.qa.isTgaRLE", {
        extension: "|GA",
        readState: "notApplicable",
        typeCode: null,
    });
    assert.equal(pipeExtension.status, "skip");
    assert.equal(pipeExtension.skipReason, "notApplicable");
    assert.equal((await evaluate("photoshop.qa.isTgaRLE", {
        extension: "TgA",
        readState: "ok",
        typeCode: 10,
    })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.isTgaRLE", {
        extension: "TGA",
        readState: "ok",
        typeCode: 2,
    })).status, "fail");

    assert.equal((await evaluate("photoshop.qa.isGray", {
        readState: "ok",
        histogram: histogram({ 0: 10 }),
    })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.isGray", {
        readState: "ok",
        histogram: histogram({ 1: 1 }),
    })).status, "fail");

    const opaqueDocument = await evaluate("photoshop.qa.hasTransparencyPixel", {
        readState: "ok",
        histograms: [histogram(), histogram(), histogram(), histogram(), histogram()],
    });
    assert.equal(opaqueDocument.status, "pass");
    assert.equal(opaqueDocument.res_des, "The document is opaque.");
    const transparentDocument = await evaluate("photoshop.qa.hasTransparencyPixel", {
        readState: "ok",
        histograms: [histogram(), histogram({ 200: 1 })],
    });
    assert.equal(transparentDocument.status, "fail");
    assert.equal(transparentDocument.icon, "warn");
    assert.equal(transparentDocument.res_des, "The document contains transparent pixels.");

    assert.equal((await evaluate(
        "photoshop.qa.namingWithSpace",
        { stem: "foo bar", fileName: "foo bar.psd" },
    )).status, "fail");
    assert.equal((await evaluate(
        "photoshop.qa.namingWithSpace",
        { stem: "foobar", fileName: "foobar.psd" },
    )).status, "pass");
});

test("parameter resolver rejects invalid select indexes, types, and unknown values", () => {
    const valueManifest = manifest("photoshop.qa.psVersion", {
        psVersion_option: { type: "select", options: "CS6|CC2020", default: 1 },
    });
    assert.deepEqual(resolveRuleParameters(valueManifest, {}).parameters, { psVersion_option: 1 });
    assert.equal(resolveRuleParameters(valueManifest, { psVersion_option: 2 }).error?.code, "RULE_PARAMETER_TYPE");
    assert.equal(resolveRuleParameters(valueManifest, { unknown: 1 }).error?.code, "RULE_PARAMETER_UNKNOWN");
});

test("generic conditions produce deterministic notApplicable and noTarget skips", async () => {
    const appliesManifest = manifest("photoshop.qa.totalLayers");
    appliesManifest.appliesWhen = { field: "mode", op: "eq", value: 2 };
    const notApplicable = await evaluateRule({
        manifest: appliesManifest,
        collector: { actual: { mode: 1, topLevelCount: 2 }, evidence: [] },
    });
    assert.equal(notApplicable.skipReason, "notApplicable");

    const targetManifest = manifest("photoshop.qa.totalLayers");
    targetManifest.target = {
        type: "layers",
        where: { all: [{ field: "visibleCount", op: "gt", value: 0 }] },
    };
    const noTarget = await evaluateRule({
        manifest: targetManifest,
        collector: { actual: { visibleCount: 0, topLevelCount: 2 }, evidence: [] },
    });
    assert.equal(noTarget.skipReason, "noTarget");
});
