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

const configurableRules = new Map<string, RuleManifest>(await Promise.all([
    "background_exist", "alpha_bit_count", "is_tga_rle", "resolution_check", "total_layers",
].map(async (packageName): Promise<[string, RuleManifest]> => {
    const rule = JSON.parse(await readFile(new URL(
        `../extend_script/src/qa/${packageName}/rule.json`, import.meta.url,
    ), "utf8")) as RuleManifest;
    return [rule.checker, rule];
})));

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
        manifest: manifest(checker, parameters ?? configurableRules.get(checker)?.parameters),
        collector: { actual, evidence: [{ kind: "fact" as const, source: "test" }] },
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

test("all 19 QA Checker registrations reject malformed collector actual values", async () => {
    const checkers = [
        "photoshop.qa.extIsLowercase",
        "photoshop.qa.psVersion",
        "photoshop.qa.resolutionCheck",
        "photoshop.qa.colorModeCheck",
        "photoshop.qa.alphaBitCount",
        "photoshop.qa.backgroundExist",
        "photoshop.qa.totalLayers",
        "photoshop.qa.layerNamingCheck",
        "photoshop.qa.layerNamingMeaningCheck",
        "photoshop.qa.layerNameingCopyCheck",
        "photoshop.qa.hasEmptyLayer",
        "photoshop.qa.hasHiddenLayer",
        "photoshop.qa.hasOverSizeLayer",
        "photoshop.qa.zeroFillOpacityLayer",
        "photoshop.qa.colorThresholdValue",
        "photoshop.qa.isTgaRLE",
        "photoshop.qa.isGray",
        "photoshop.qa.hasTransparencyPixel",
        "photoshop.qa.namingWithSpace",
    ];
    for (const checker of checkers) {
        const checked = await evaluate(checker, {});
        assert.equal(checked.error?.code, "COLLECTOR_CONTRACT_INVALID", checker);
    }
    assert.equal((await evaluate("photoshop.qa.resolutionCheck", { width: Number.NaN, height: 1 })).error?.code,
        "COLLECTOR_CONTRACT_INVALID");
    assert.equal((await evaluate("photoshop.qa.layerNamingCheck", [{ name: "layer" }])).error?.code,
        "COLLECTOR_CONTRACT_INVALID");
    assert.equal((await evaluate("photoshop.qa.isGray", { readState: "ok", histogram: [0] })).error?.code,
        "COLLECTOR_CONTRACT_INVALID");
});

test("C01-C07 evaluators emit English messages and preserve basic COM values", async () => {
    assert.equal((await evaluate("photoshop.qa.extIsLowercase", {
        extension: "png", fileName: "image.png", stem: "image",
    })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.extIsLowercase", {
        extension: "PNG", fileName: "image.PNG", stem: "image",
    })).status, "fail");

    const versionParameters = {
        targetMajorVersion: {
            type: "select",
            options: [
                { label: "CC2026", value: 27 },
                { label: "CC2025", value: 26 },
                { label: "CC2024", value: 25 },
                { label: "CC2023", value: 24 },
                { label: "CC2022", value: 23 },
                { label: "CC2021", value: 22 },
                { label: "CC2020", value: 21 },
                { label: "CS6", value: 13 },
            ],
            default: 27,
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
        }, versionParameters, { targetMajorVersion: versionPairs[index][1] })).status, "pass");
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
        targetMajorVersion: { type: "select", options: [{ label: "Unknown", value: 999 }], default: 999 },
    })).status, "fail");
    const reorderedVersionParameters = {
        targetMajorVersion: {
            type: "select",
            options: [{ label: "CS6", value: 13 }, { label: "CC2026", value: 27 }],
            default: 13,
        },
    } as const;
    assert.equal((await evaluate("photoshop.qa.psVersion", {
        version: "13.0.0",
        majorVersion: 13,
    }, reorderedVersionParameters)).status, "pass");
    assert.equal((await evaluate("photoshop.qa.psVersion", {
        version: "27.0.0",
        majorVersion: 27,
    }, reorderedVersionParameters, { targetMajorVersion: 27 })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.psVersion", {
        version: "27.0.0",
        majorVersion: 27,
    }, versionParameters, { targetMajorVersion: 28 })).status, "error");

    const resolutionParameters = {
        w: { type: "integer", default: 2048, minimum: 1 },
        h: { type: "integer", default: 2048, minimum: 1 },
    } as const;
    assert.equal((await evaluate("photoshop.qa.resolutionCheck", {
        width: 2048,
        height: 2048,
    }, resolutionParameters)).res_des, "Dimensions: 2048x2048 px; expected: 2048x2048 px.");
    assert.equal((await evaluate("photoshop.qa.resolutionCheck", {
        width: 2048,
        height: 2047,
    }, resolutionParameters)).status, "fail");

    const colorParameters = {
        mode: {
            type: "select",
            options: [
                { label: "Grayscale", value: 1 },
                { label: "RGB", value: 2 },
                { label: "CMYK", value: 3 },
                { label: "Lab", value: 4 },
                { label: "Bitmap", value: 5 },
                { label: "IndexedColor", value: 6 },
                { label: "MultiChannel", value: 7 },
                { label: "Duotone", value: 8 },
            ],
            required: true,
        },
        bitsPerChannel: {
            type: "select",
            options: [
                { label: "8 bit", value: 8 },
                { label: "16 bit", value: 16 },
                { label: "32 bit", value: 32 },
                { label: "1 bit", value: 1 },
            ],
            required: true,
        },
    } as const;
    assert.equal((await evaluate("photoshop.qa.colorModeCheck", {
        mode: 2,
        bitsPerChannel: 8,
    }, colorParameters, {
        mode: 2,
        bitsPerChannel: 8,
    })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.colorModeCheck", {
        mode: 3,
        bitsPerChannel: 8,
    }, colorParameters, {
        mode: 2,
        bitsPerChannel: 8,
    })).res_des, "The color mode is incorrect, but the bit depth is correct.");
    assert.equal((await evaluate("photoshop.qa.colorModeCheck", {
        mode: 5,
        bitsPerChannel: 1,
    }, colorParameters, {
        mode: 5,
        bitsPerChannel: 1,
    })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.colorModeCheck", {
        mode: 5,
        bitsPerChannel: 1,
    }, colorParameters, {
        mode: 5,
        bitsPerChannel: 8,
    })).res_des, "The color mode is correct, but the bit depth is incorrect.");
    assert.equal((await evaluate("photoshop.qa.colorModeCheck", {
        mode: 2,
        bitsPerChannel: 8,
    }, colorParameters)).error?.code, "RULE_PARAMETER_REQUIRED");

    const alpha = await evaluate("photoshop.qa.alphaBitCount", {
        alphaChannelCount: 1,
        bitsPerChannel: 8,
        channelCount: 4,
        channelKinds: ["component", "component", "component", "maskedArea"],
        componentChannelCount: 3,
        mode: 2,
        spotChannelCount: 0,
        unknownChannelCount: 0,
    });
    assert.equal(alpha.res_des,
        "Alpha channels: 1; 32 bits/pixel. Bit depth: 8 bits/channel; expected: 8 bits/channel.");
    assert.equal(alpha.icon, "right");
    assert.equal((await evaluate("photoshop.qa.alphaBitCount", {
        alphaChannelCount: 0,
        bitsPerChannel: 8,
        channelCount: 4,
        channelKinds: ["component", "component", "component", "component"],
        componentChannelCount: 4,
        mode: 2,
        spotChannelCount: 0,
        unknownChannelCount: 0,
    })).res_des, "No alpha channels; 32 bits/pixel. Bit depth: 8 bits/channel; expected: 8 bits/channel.");
    assert.equal((await evaluate("photoshop.qa.alphaBitCount", {
        alphaChannelCount: 0,
        bitsPerChannel: 8,
        channelCount: 5,
        channelKinds: ["component", "component", "component", "component", "spotColor"],
        componentChannelCount: 4,
        mode: 2,
        spotChannelCount: 1,
        unknownChannelCount: 0,
    })).res_des,
        "No alpha channels; spot channels: 1; 40 bits/pixel. Bit depth: 8 bits/channel; expected: 8 bits/channel.");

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
        "Top-level layers and groups: 7; expected: eq 1.",
    );
});

test("background yes/no conditions compare both existence states", async () => {
    for (const expected of ["yes", "no"]) {
        for (const exists of [true, false]) {
            const actual = { exists, name: exists ? "背景" : null, node: exists ? node : null };
            const checked = await evaluate("photoshop.qa.backgroundExist", actual, undefined, { expected });
            const passed = exists === (expected === "yes");
            assert.equal(checked.status, passed ? "pass" : "fail");
            assert.equal(checked.icon, passed ? "right" : "error");
            assert.equal(checked.actual, actual);
            assert.match(checked.res_des, new RegExp(`exists: ${exists ? "yes" : "no"}; expected: ${expected}`));
        }
    }
});

test("TGA manifest delegates fixed RLE semantics to its checker without scalar assertions or parameters", async () => {
    const rule = configurableRules.get("photoshop.qa.isTgaRLE")!;
    assert.equal(rule.parameters, undefined);
    assert.equal(rule.appliesWhen, undefined);
    assert.equal(rule.assertion, undefined);
    assert.deepEqual(rule.target, { type: "file" });
    const evidence = [{ kind: "fact" as const, source: "TGA.header.imageType" }];
    for (const extension of ["tga", "TGA", "TgA"]) {
        for (const typeCode of [9, 10, 32, 33, 0, 1, 2, 3, 11, 255]) {
            const actual = { extension, readState: "ok", typeCode };
            const checked = await evaluateRule({ manifest: rule, collector: { actual, evidence } });
            const passed = [9, 10, 32, 33].includes(typeCode);
            assert.equal(checked.status, passed ? "pass" : "fail", `${extension}: ${typeCode}`);
            assert.equal(checked.icon, passed ? "right" : "error");
            assert.equal(checked.actual, actual);
            assert.equal(checked.evidence, evidence);
            assert.equal(checked.res_des, `TGA header image type: ${typeCode}; required RLE types: 9, 10, 32, 33.`);
        }
    }
    for (const extension of ["png", "psd", "", "|GA", "T|A", "TG|"]) {
        const skipped = await evaluateRule({
            manifest: rule,
            collector: { actual: { extension, readState: "notApplicable", typeCode: null }, evidence },
        });
        assert.equal(skipped.status, "skip");
        assert.equal(skipped.skipReason, "notApplicable");
    }
    for (const [readState, code] of [["openError", "FILE_OPEN"], ["readError", "FILE_READ"]]) {
        const checked = await evaluateRule({
            manifest: rule,
            collector: { actual: { extension: "tga", readState, typeCode: null }, evidence },
        });
        assert.equal(checked.status, "error");
        assert.equal(checked.error?.code, code);
    }
});

test("alpha bit depth compares all four options independently of channel statistics", async () => {
    for (const bitsPerChannel of [1, 8, 16, 32]) {
        for (const expected of [1, 8, 16, 32]) {
            for (const channelKinds of [
                ["component"],
                ["component", "component", "component", "maskedArea", "spotColor", "unknown"],
            ]) {
                const actual = {
                    bitsPerChannel,
                    channelCount: channelKinds.length,
                    channelKinds,
                    alphaChannelCount: channelKinds.length === 1 ? 0 : 1,
                    componentChannelCount: channelKinds.length === 1 ? 1 : 3,
                    mode: channelKinds.length === 1 ? 1 : 2,
                    spotChannelCount: channelKinds.length === 1 ? 0 : 1,
                    unknownChannelCount: channelKinds.length === 1 ? 0 : 1,
                };
                const checked = await evaluate("photoshop.qa.alphaBitCount", actual, undefined, {
                    bitsPerChannel: expected,
                });
                const passed = bitsPerChannel === expected;
                assert.equal(checked.status, passed ? "pass" : "fail");
                assert.equal(checked.icon, passed ? "right" : "error");
                assert.equal(checked.actual, actual);
                assert.ok(checked.res_des.includes(`${bitsPerChannel * channelKinds.length} bits/pixel`));
                assert.ok(checked.res_des.includes(`expected: ${expected} bits/channel`));
                if (channelKinds.length > 1) {
                    assert.match(checked.res_des, /Alpha channels: 1; spot channels: 1; unclassified channels: 1/);
                }
            }
        }
    }
});

test("resolution compares width and height independently with per-dimension defaults", async () => {
    for (const [width, height, status] of [
        [1920, 1080, "pass"], [1919, 1080, "fail"], [1920, 1079, "fail"], [1080, 1920, "fail"],
    ] as const) {
        const checked = await evaluate("photoshop.qa.resolutionCheck", { width, height }, undefined, {
            w: 1920, h: 1080,
        });
        assert.equal(checked.status, status);
        assert.equal(checked.icon, status === "pass" ? "right" : "error");
        assert.equal(checked.res_des, `Dimensions: ${width}x${height} px; expected: 1920x1080 px.`);
    }
    for (const [actual, overrides] of [
        [{ width: 2048, height: 2048 }, {}],
        [{ width: 1920, height: 2048 }, { w: 1920 }],
        [{ width: 2048, height: 1080 }, { h: 1080 }],
    ]) {
        assert.equal((await evaluate("photoshop.qa.resolutionCheck", actual, undefined, overrides)).status, "pass");
    }
});

test("total layers supports all numeric comparisons including zero and default equals one", async () => {
    const outcomes = {
        eq: [false, true, false], neq: [true, false, true],
        gt: [false, false, true], gte: [false, true, true],
        lt: [true, false, false], lte: [true, true, false],
    };
    for (const [op, expected] of Object.entries(outcomes)) {
        for (const topLevelCount of [0, 1, 2]) {
            const checked = await evaluate("photoshop.qa.totalLayers", { topLevelCount }, undefined, { op, count: 1 });
            assert.equal(checked.status, expected[topLevelCount] ? "pass" : "fail", `${topLevelCount} ${op} 1`);
            assert.equal(checked.icon, expected[topLevelCount] ? "right" : "error");
            assert.equal(checked.res_des, `Top-level layers and groups: ${topLevelCount}; expected: ${op} 1.`);
        }
    }
    assert.equal((await evaluate("photoshop.qa.totalLayers", { topLevelCount: 0 }, undefined, { count: 0 })).status,
        "pass");
    assert.equal((await evaluate("photoshop.qa.totalLayers", { topLevelCount: 1 })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.totalLayers", { topLevelCount: 0 })).status, "fail");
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

test("C08 and C19 apply explicit ASCII and U+0020 whitespace policies", async () => {
    for (const name of ["A", "z", "0", "_", "/", "A B", "A/B_09"]) {
        assert.equal((await evaluate("photoshop.qa.layerNamingCheck", [{ name, node }])).status, "pass", name);
    }
    for (const name of ["A\tB", "A\nB", "A\u00a0B", "A\u3000B", "fullwidthＡ", "中文"]) {
        assert.equal((await evaluate("photoshop.qa.layerNamingCheck", [{ name, node }])).status, "fail", name);
    }
    assert.equal((await evaluate("photoshop.qa.namingWithSpace", {
        extension: "psd", fileName: "A B.psd", stem: "A B",
    })).status, "fail");
    for (const stem of ["A\tB", "A\nB", "A\u00a0B", "A\u3000B"]) {
        assert.equal((await evaluate("photoshop.qa.namingWithSpace", {
            extension: "psd", fileName: `${stem}.psd`, stem,
        })).status, "pass", stem);
    }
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
        collector: { actual, evidence: [{ kind: "fact" as const, source: "test" }] },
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
        kind: "lexicon",
        source: "provider",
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
        kind: "lexicon",
        source: "provider",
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
        channel: {
            type: "select",
            options: [
                { label: "RGB", value: 0 },
                { label: "R", value: 1 },
                { label: "G", value: 2 },
                { label: "B", value: 3 },
                { label: "Saturation", value: 4 },
                { label: "Brightness", value: 5 },
            ],
            required: true,
        },
        minimum: { type: "integer", default: 40, minimum: 0, maximum: 255 },
        maximum: { type: "integer", default: 239, minimum: 0, maximum: 255 },
    } as const;
    const overrides = { channel: 0 };
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        channel: 0,
        mode: 2,
        readState: "ok",
        histograms: [histogram({ 0: 1 }), histogram(), histogram()],
    }, parameters, overrides)).status, "fail");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        channel: 1,
        mode: 2,
        readState: "ok",
        histograms: [histogram({ 0: 1, 255: 1 })],
    }, parameters, { channel: 1, minimum: 0, maximum: 255 })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        channel: 1,
        mode: 2,
        readState: "ok",
        histograms: [histogram({ 128: 1 })],
    }, parameters, { channel: 1, minimum: 128, maximum: 128 })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        channel: 1,
        mode: 2,
        readState: "ok",
        histograms: [histogram({ 127: 1 })],
    }, parameters, { channel: 1, minimum: 128, maximum: 128 })).status, "fail");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        channel: 0,
        mode: 1,
        readState: "notRgb",
        histograms: [],
    }, parameters, overrides)).error?.code, "DOCUMENT_NOT_RGB");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        channel: 0,
        mode: 2,
        readState: "noReadableLayer",
        histograms: [],
    }, parameters, overrides)).error?.code, "HISTOGRAM_UNAVAILABLE");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        channel: 4,
        mode: 2,
        readState: "ok",
        histograms: [histogram({ 240: 1 })],
    }, parameters, { channel: 4 })).status, "fail");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        channel: 5,
        mode: 2,
        readState: "ok",
        histograms: [histogram({ 128: 1 })],
    }, parameters, { channel: 5 })).status, "pass");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        channel: 4,
        mode: 2,
        readState: "hsbUnavailable",
        histograms: [],
    }, parameters, { channel: 4 })).error?.code, "HSB_UNAVAILABLE");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        channel: 4,
        mode: 2,
        readState: "parameterMissing",
        histograms: [],
    }, parameters, { channel: 4 })).error?.code, "COLLECTOR_PARAMETER_INVALID");
    assert.equal((await evaluate("photoshop.qa.colorThresholdValue", {
        channel: 6,
        mode: 2,
        readState: "parameterMissing",
        histograms: [],
    }, parameters, { channel: 6 })).error?.code, "RULE_PARAMETER_TYPE");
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
        { extension: "psd", stem: "foo bar", fileName: "foo bar.psd" },
    )).status, "fail");
    assert.equal((await evaluate(
        "photoshop.qa.namingWithSpace",
        { extension: "psd", stem: "foobar", fileName: "foobar.psd" },
    )).status, "pass");
});

test("parameter resolver rejects invalid semantic values, ranges, relations, and unknown values", () => {
    const valueManifest = manifest("photoshop.qa.psVersion", {
        targetMajorVersion: {
            type: "select",
            options: [{ label: "CS6", value: 13 }, { label: "CC2020", value: 21 }],
            default: 21,
        },
        minimum: { type: "integer", minimum: 0, maximum: 255, default: 40 },
        maximum: { type: "integer", minimum: 0, maximum: 255, default: 239 },
    });
    valueManifest.parameterRelations = [{ left: "minimum", op: "lte", right: "maximum" }];
    assert.deepEqual(resolveRuleParameters(valueManifest, {}).parameters, {
        targetMajorVersion: 21,
        minimum: 40,
        maximum: 239,
    });
    assert.equal(resolveRuleParameters(valueManifest, { targetMajorVersion: 2 }).error?.code, "RULE_PARAMETER_TYPE");
    assert.equal(resolveRuleParameters(valueManifest, { minimum: -1 }).error?.code, "RULE_PARAMETER_RANGE");
    assert.equal(resolveRuleParameters(valueManifest, { minimum: 240, maximum: 40 }).error?.code,
        "RULE_PARAMETER_RELATION");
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
