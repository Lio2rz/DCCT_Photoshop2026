import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { resolveIncludes } from "../src/extendscript/include-resolver.ts";

const repositoryRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const sourceRoot = join(repositoryRoot, "extend_script", "src");
const qaRoot = join(sourceRoot, "qa");
const sharedRoot = join(qaRoot, "_shared");

async function collectorCode(packageName: string): Promise<string> {
    const entryPath = join(qaRoot, packageName, `${packageName}.jsx`);
    const resolution = await resolveIncludes(sourceRoot, entryPath);
    assert.deepEqual(resolution.diagnostics, []);
    return resolution.code.replace(/^#target\s+photoshop\s*$/m, "");
}

async function runCollector(
    packageName: string,
    globals: Record<string, unknown>,
): Promise<{ result: string; runtime: Record<string, unknown> }> {
    const runtime: Record<string, unknown> = { ...globals };
    const result = runInNewContext(await collectorCode(packageName), runtime, { filename: `${packageName}.jsx` });
    assert.equal(typeof result, "string");
    return { result: result as string, runtime };
}

async function loadShared(name: string): Promise<Record<string, unknown>> {
    const runtime: Record<string, unknown> = {};
    const path = join(sharedRoot, name);
    runInNewContext(await readFile(path, "utf8"), runtime, { filename: path });
    return runtime;
}

test("shared QA includes contain only highly reused package-neutral primitives", async () => {
    const expectedShared = ["collector_result.jsxinc", "document.jsxinc", "histogram.jsxinc", "layer_tree.jsxinc"];
    const sharedFiles = (await readdir(sharedRoot)).sort((left, right) => left.localeCompare(right, "en"));
    assert.deepEqual(sharedFiles, expectedShared);

    const usage: Record<string, number> = {};
    for (const sharedFile of sharedFiles) {
        usage[sharedFile] = 0;
        const source = await readFile(join(sharedRoot, sharedFile), "utf8");
        assert.doesNotMatch(source, /qaCollect|collectActual|executeAction|ActionDescriptor|__dcctoolArguments/);
    }

    const packageNames = (await readdir(qaRoot, { withFileTypes: true }))
        .filter((entry) => entry.isDirectory() && entry.name !== "_shared")
        .map((entry) => entry.name)
        .sort((left, right) => left.localeCompare(right, "en"));
    assert.equal(packageNames.length, 19);
    for (const packageName of packageNames) {
        const packageFiles = await readdir(join(qaRoot, packageName));
        assert.equal(packageFiles.includes("collector.jsxinc"), false);
        const entry = await readFile(join(qaRoot, packageName, `${packageName}.jsx`), "utf8");
        assert.doesNotMatch(entry, /qa_core\.jsxinc|collector\.jsxinc/);
        for (const sharedFile of sharedFiles) {
            if (entry.indexOf(`../_shared/${sharedFile}`) !== -1) {
                usage[sharedFile] += 1;
            }
        }
    }
    for (const sharedFile of sharedFiles) {
        assert.ok(usage[sharedFile] >= 3, `${sharedFile} is only reused by ${usage[sharedFile]} packages`);
    }
});

test("collector serializer is byte-stable and sorts nested object keys", async () => {
    const runtime = await loadShared("collector_result.jsxinc");
    const qaResult = runtime.qaResult as (actual: unknown, evidence: unknown[]) => string;
    const value = { z: 2, a: { y: "line\nvalue", x: -0 }, list: [true, null] };
    const first = qaResult(value, [{ z: 1, a: 2 }]);
    const second = qaResult(value, [{ z: 1, a: 2 }]);
    assert.equal(first, second);
    assert.equal(
        first,
        "{\"actual\":{\"a\":{\"x\":0,\"y\":\"line\\nvalue\"},\"list\":[true,null],\"z\":2},"
            + "\"evidence\":[{\"a\":2,\"z\":1}]}",
    );
});

test("C03 accepts an unsaved document and returns pixel dimensions without changing preferences", async () => {
    const conversions: string[] = [];
    const psDocument = {
        width: { as: (unit: string) => { conversions.push(`width:${unit}`); return 2048; } },
        height: { as: (unit: string) => { conversions.push(`height:${unit}`); return 2048; } },
    };
    const preferences = { rulerUnits: "inches", typeUnits: "points" };
    const runtime = {
        app: { documents: [psDocument], activeDocument: psDocument, preferences },
    };
    const code = await collectorCode("resolution_check");
    const first = runInNewContext(code, runtime);
    const second = runInNewContext(code, runtime);
    assert.equal(first, second);
    assert.equal(
        first,
        "{\"actual\":{\"height\":2048,\"width\":2048},\"evidence\":["
            + "{\"kind\":\"fact\",\"source\":\"Document.height\",\"unit\":\"px\",\"value\":2048},"
            + "{\"kind\":\"fact\",\"source\":\"Document.width\",\"unit\":\"px\",\"value\":2048}]}",
    );
    assert.deepEqual(conversions, ["height:px", "width:px", "height:px", "width:px"]);
    assert.deepEqual(preferences, { rulerUnits: "inches", typeUnits: "points" });
});

test("C03 propagates NO_ACTIVE_DOCUMENT when no document is open", async () => {
    const code = await collectorCode("resolution_check");
    assert.throws(() => runInNewContext(code, {
        app: { documents: [] },
    }), /NO_ACTIVE_DOCUMENT/);
});

test("C04 normalizes Bitmap mode and one-bit channels without mutating the document", async () => {
    const psDocument = { bitsPerChannel: "one", mode: "bitmap" };
    const globals = {
        app: { documents: [psDocument], activeDocument: psDocument },
        BitsPerChannelType: {
            ONE: "one",
            EIGHT: "eight",
            SIXTEEN: "sixteen",
            THIRTYTWO: "thirtytwo",
        },
        DocumentMode: {
            GRAYSCALE: "grayscale",
            RGB: "rgb",
            CMYK: "cmyk",
            LAB: "lab",
            BITMAP: "bitmap",
            INDEXEDCOLOR: "indexed",
            MULTICHANNEL: "multichannel",
            DUOTONE: "duotone",
        },
    };
    const first = await runCollector("color_mode_check", globals);
    const second = await runCollector("color_mode_check", globals);

    assert.equal(first.result, second.result);
    assert.deepEqual(JSON.parse(first.result), {
        actual: { bitsPerChannel: 1, mode: 5 },
        evidence: [
            { kind: "fact", source: "Document.mode", value: 5 },
            { kind: "fact", source: "Document.bitsPerChannel", unit: "bits", value: 1 },
        ],
    });
    assert.deepEqual(psDocument, { bitsPerChannel: "one", mode: "bitmap" });
});

test("C04 propagates NO_ACTIVE_DOCUMENT when no document is open", async () => {
    await assert.rejects(async () => runCollector("color_mode_check", {
        app: { documents: [] },
    }), /NO_ACTIVE_DOCUMENT/);
});

test("C05 classifies component, alpha, spot, and unknown channels without assuming RGB", async () => {
    const runtimeEnums = {
        BitsPerChannelType: { ONE: "one", EIGHT: "eight", SIXTEEN: "sixteen", THIRTYTWO: "thirtytwo" },
        ChannelType: {
            COMPONENT: "component",
            MASKEDAREA: "masked",
            SELECTEDAREA: "selected",
            SPOTCOLOR: "spot",
        },
        DocumentMode: {
            BITMAP: "bitmap",
            CMYK: "cmyk",
            DUOTONE: "duotone",
            GRAYSCALE: "grayscale",
            INDEXEDCOLOR: "indexed",
            LAB: "lab",
            MULTICHANNEL: "multichannel",
            RGB: "rgb",
        },
    };
    const channels = [
        { kind: "component" },
        { kind: "component" },
        { kind: "component" },
        { kind: "component" },
        { kind: "masked" },
        { kind: "selected" },
        { kind: "spot" },
        { kind: "unexpected" },
    ];
    const psDocument = { bitsPerChannel: "eight", channels, mode: "cmyk" };
    const globals = {
        ...runtimeEnums,
        app: { documents: [psDocument], activeDocument: psDocument },
    };
    const first = await runCollector("alpha_bit_count", globals);
    const second = await runCollector("alpha_bit_count", globals);

    assert.equal(first.result, second.result);
    assert.deepEqual(JSON.parse(first.result), {
        actual: {
            alphaChannelCount: 2,
            bitsPerChannel: 8,
            channelCount: 8,
            channelKinds: [
                "component",
                "component",
                "component",
                "component",
                "maskedArea",
                "selectedArea",
                "spotColor",
                "unknown",
            ],
            componentChannelCount: 4,
            mode: 3,
            spotChannelCount: 1,
            unknownChannelCount: 1,
        },
        evidence: [
            { kind: "fact", source: "Document.bitsPerChannel", unit: "bits", value: 8 },
            {
                details: {
                    alphaChannelCount: 2,
                    componentChannelCount: 4,
                    mode: 3,
                    spotChannelCount: 1,
                    unknownChannelCount: 1,
                },
                kind: "fact",
                source: "Document.channels",
                value: 8,
            },
        ],
    });
    assert.deepEqual(channels.map((channel) => channel.kind), [
        "component",
        "component",
        "component",
        "component",
        "masked",
        "selected",
        "spot",
        "unexpected",
    ]);
});

test("C05 propagates NO_ACTIVE_DOCUMENT when no document is open", async () => {
    await assert.rejects(async () => runCollector("alpha_bit_count", {
        app: { documents: [] },
    }), /NO_ACTIVE_DOCUMENT/);
});

test("C06 identifies the Photoshop background object independently of its localized name", async () => {
    const backgroundLayer = { isBackgroundLayer: true, name: "背景" };
    const psDocument = { artLayers: [{ name: "Artwork" }, backgroundLayer], backgroundLayer };
    const globals = { app: { documents: [psDocument], activeDocument: psDocument } };
    const first = await runCollector("background_exist", globals);
    const second = await runCollector("background_exist", globals);

    assert.equal(first.result, second.result);
    assert.deepEqual(JSON.parse(first.result), {
        actual: {
            exists: true,
            name: "背景",
            node: { containerPath: [], index: 1, name: "背景", objectType: "artLayer" },
        },
        evidence: [{
            details: { name: "背景" },
            kind: "fact",
            source: "Document.backgroundLayer",
            value: true,
        }],
    });
    assert.deepEqual(backgroundLayer, { isBackgroundLayer: true, name: "背景" });
});

test("C06 does not treat an ordinary layer named Background as a background object", async () => {
    const ordinaryLayer = { isBackgroundLayer: false, name: "Background" };
    const psDocument: Record<string, unknown> = { artLayers: [ordinaryLayer] };
    Object.defineProperty(psDocument, "backgroundLayer", {
        get: () => { throw new Error("NO_BACKGROUND_LAYER"); },
    });

    const execution = await runCollector("background_exist", {
        app: { documents: [psDocument], activeDocument: psDocument },
    });
    assert.deepEqual(JSON.parse(execution.result), {
        actual: { exists: false, name: null, node: null },
        evidence: [{
            details: { name: null },
            kind: "fact",
            source: "Document.backgroundLayer",
            value: false,
        }],
    });
});

test("C06 propagates NO_ACTIVE_DOCUMENT when no document is open", async () => {
    await assert.rejects(async () => runCollector("background_exist", {
        app: { documents: [] },
    }), /NO_ACTIVE_DOCUMENT/);
});

test("T1 traversal is ArtLayer then LayerSet then recursive with stable nodes", async () => {
    const childGroup = { name: "nested", artLayers: [{ name: "child" }], layerSets: [] };
    const psDocument = { artLayers: [{ name: "top" }], layerSets: [childGroup] };
    const execution = await runCollector("layer_naming_check", {
        app: { documents: [psDocument], activeDocument: psDocument },
    });
    const records = JSON.parse(execution.result).actual as Array<{
        name: string;
        node: { containerPath: number[]; objectType: string; index: number };
    }>;
    assert.deepEqual(records.map((item) => item.name), ["top", "nested", "child"]);
    assert.equal(records[1]?.node.objectType, "layerSet");
    assert.deepEqual(records[2]?.node.containerPath, [0]);
});

test("C10 preserves raw names and independent object-type and container sets", async () => {
    const childGroup = {
        name: "body",
        artLayers: [{ name: "body \u62f7\u8d1d 2" }],
        layerSets: [],
    };
    const psDocument = {
        artLayers: [{ name: "body" }, { name: "body copyy" }],
        layerSets: [childGroup],
    };
    const globals = { app: { documents: [psDocument], activeDocument: psDocument } };
    const first = await runCollector("layer_nameing_copy_check", globals);
    const second = await runCollector("layer_nameing_copy_check", globals);

    assert.equal(first.result, second.result);
    assert.deepEqual(JSON.parse(first.result), {
        actual: {
            containers: [
                {
                    artLayers: [
                        {
                            name: "body",
                            node: { containerPath: [], index: 0, name: "body", objectType: "artLayer" },
                        },
                        {
                            name: "body copyy",
                            node: { containerPath: [], index: 1, name: "body copyy", objectType: "artLayer" },
                        },
                    ],
                    containerPath: [],
                    layerSets: [
                        {
                            name: "body",
                            node: { containerPath: [], index: 0, name: "body", objectType: "layerSet" },
                        },
                    ],
                },
                {
                    artLayers: [
                        {
                            name: "body \u62f7\u8d1d 2",
                            node: {
                                containerPath: [0],
                                index: 0,
                                name: "body \u62f7\u8d1d 2",
                                objectType: "artLayer",
                            },
                        },
                    ],
                    containerPath: [0],
                    layerSets: [],
                },
            ],
        },
        evidence: [{ kind: "fact", source: "Document.layerTree.containers", value: 2 }],
    });
    assert.deepEqual(psDocument, {
        artLayers: [{ name: "body" }, { name: "body copyy" }],
        layerSets: [childGroup],
    });
});

test("C11 preserves off-canvas and zero-area bounds as pixels without mutating layers", async () => {
    const pixelUnits: string[] = [];
    const unit = (value: number) => ({
        as(unitName: string) {
            pixelUnits.push(unitName);
            return value;
        },
    });
    const offCanvasLayer = {
        bounds: [unit(-10), unit(0), unit(0), unit(10)],
        name: "off-canvas",
    };
    const zeroWidthLayer = {
        bounds: [unit(5), unit(5), unit(5), unit(10)],
        name: "zero-width",
    };
    const childGroup = { name: "nested", artLayers: [zeroWidthLayer], layerSets: [] };
    const psDocument = { artLayers: [offCanvasLayer], layerSets: [childGroup] };
    const globals = { app: { documents: [psDocument], activeDocument: psDocument } };
    const first = await runCollector("has_empty_layer", globals);
    const second = await runCollector("has_empty_layer", globals);

    assert.equal(first.result, second.result);
    const layers = JSON.parse(first.result).actual.layers as Array<{
        bounds: number[];
        name: string;
        node: { containerPath: number[] };
    }>;
    assert.deepEqual(layers.map((layer) => layer.bounds), [[-10, 0, 0, 10], [5, 5, 5, 10]]);
    assert.deepEqual(layers[1]?.node.containerPath, [0]);
    assert.deepEqual(pixelUnits, new Array(16).fill("px"));
    assert.equal(offCanvasLayer.name, "off-canvas");
    assert.equal(zeroWidthLayer.name, "zero-width");
});

test("C15 reads RGB histograms in an isolated duplicate without changing the selected original", async () => {
    let duplicateClosed = false;
    let duplicateDeselected = 0;
    let originalSelectionTouched = false;
    const selectedComponents: number[] = [];
    const sourceHistograms = [[1, 2], [3, 4], [5, 6]];
    const duplicateLayer = { name: "duplicate", visible: true };
    let activeChannels: Array<{ index: number }> = [];
    const componentChannels = sourceHistograms.map((histogram, index) => ({
        index,
        get histogram(): number[] {
            if (activeChannels[0]?.index !== index) { throw new Error("component channel is not active"); }
            return histogram;
        },
    }));
    const duplicate = {
        get activeChannels(): Array<{ index: number }> { return activeChannels; },
        set activeChannels(value: Array<{ index: number }>) {
            activeChannels = value;
            selectedComponents.push(value[0]?.index ?? -1);
        },
        activeLayer: duplicateLayer,
        artLayers: [duplicateLayer],
        close: () => { duplicateClosed = true; },
        componentChannels,
        layerSets: [],
        selection: { deselect: () => { duplicateDeselected += 1; } },
    };
    const originalLayer = { name: "original", visible: true };
    const originalChannels = [{ name: "original channel" }];
    const psDocument = {
        activeChannels: originalChannels,
        activeLayer: originalLayer,
        artLayers: [originalLayer],
        duplicate: () => duplicate,
        layerSets: [],
        mode: 2,
        selection: { deselect: () => { originalSelectionTouched = true; } },
    };
    const execution = await runCollector("color_threshold_value", {
        __dcctoolArguments: { channel: 0 },
        app: { documents: [psDocument], activeDocument: psDocument },
        DocumentMode: {
            BITMAP: 5, CMYK: 3, DUOTONE: 8, GRAYSCALE: 1, INDEXEDCOLOR: 6,
            LAB: 4, MULTICHANNEL: 7, RGB: 2,
        },
        SaveOptions: { DONOTSAVECHANGES: 0 },
    });
    const actual = JSON.parse(execution.result).actual as { histograms: number[][]; readState: string };
    assert.equal(actual.readState, "ok");
    assert.deepEqual(actual.histograms, sourceHistograms);
    assert.equal(duplicateClosed, true);
    assert.equal(duplicateDeselected, 1);
    assert.equal(originalSelectionTouched, false);
    assert.equal(psDocument.activeLayer, originalLayer);
    assert.equal(psDocument.activeChannels, originalChannels);
    assert.deepEqual(selectedComponents, [0, 1, 2]);
    assert.equal((execution.runtime.app as { activeDocument: unknown }).activeDocument, psDocument);
});

test("C15 reads saturation from a flattened isolated HSB duplicate", async () => {
    let duplicateClosed = false;
    let duplicateDeselected = 0;
    let duplicateArguments: unknown[] = [];
    const actions: Array<{ descriptor: MockActionDescriptor; event: string; mode: number }> = [];
    const saturationHistogram = [7, 11];
    const duplicateLayer = { name: "merged", visible: true };
    let activeChannels: Array<{ index: number }> = [];
    const componentChannels = [[1, 2], saturationHistogram, [5, 6]].map((histogram, index) => ({
        index,
        get histogram(): number[] {
            if (activeChannels[0]?.index !== index) { throw new Error("component channel is not active"); }
            return histogram;
        },
    }));
    const duplicate = {
        get activeChannels(): Array<{ index: number }> { return activeChannels; },
        set activeChannels(value: Array<{ index: number }>) { activeChannels = value; },
        activeLayer: duplicateLayer,
        artLayers: [duplicateLayer],
        close: () => { duplicateClosed = true; },
        componentChannels,
        layerSets: [],
        selection: { deselect: () => { duplicateDeselected += 1; } },
    };
    const psDocument = {
        duplicate: (...args: unknown[]) => { duplicateArguments = args; return duplicate; },
        mode: 2,
    };
    class MockActionDescriptor {
        readonly enumerated: string[][] = [];

        putEnumerated(key: string, type: string, value: string): void {
            this.enumerated.push([key, type, value]);
        }
    }
    const execution = await runCollector("color_threshold_value", {
        __dcctoolArguments: { channel: 4 },
        app: { documents: [psDocument], activeDocument: psDocument },
        ActionDescriptor: MockActionDescriptor,
        charIDToTypeID: (value: string) => value,
        DialogModes: { NO: 3 },
        DocumentMode: {
            BITMAP: 5, CMYK: 3, DUOTONE: 8, GRAYSCALE: 1, INDEXEDCOLOR: 6,
            LAB: 4, MULTICHANNEL: 7, RGB: 2,
        },
        executeAction: (event: string, descriptor: MockActionDescriptor, mode: number) => {
            actions.push({ descriptor, event, mode });
        },
        SaveOptions: { DONOTSAVECHANGES: 0 },
    });
    const actual = JSON.parse(execution.result).actual as { histograms: number[][]; readState: string };
    assert.equal(actual.readState, "ok");
    assert.deepEqual(actual.histograms, [saturationHistogram]);
    assert.equal(duplicateArguments.length, 2);
    assert.equal(duplicateArguments[0], undefined);
    assert.equal(duplicateArguments[1], true);
    assert.equal(duplicateDeselected, 1);
    assert.equal(duplicateClosed, true);
    assert.deepEqual(actions.map((action) => ({
        enumerated: action.descriptor.enumerated,
        event: action.event,
        mode: action.mode,
    })), [{
        enumerated: [["Inpt", "ClrS", "RGBC"], ["Otpt", "ClrS", "HSBl"]],
        event: "HsbP",
        mode: 3,
    }]);
    assert.equal(activeChannels[0]?.index, 1);
    assert.equal((execution.runtime.app as { activeDocument: unknown }).activeDocument, psDocument);
});

test("C15 closes the HSB duplicate and restores the source document when conversion fails", async () => {
    let duplicateClosed = false;
    const duplicate = {
        artLayers: [{ name: "merged", visible: true }],
        close: () => { duplicateClosed = true; },
        layerSets: [],
        selection: { deselect() {} },
    };
    const psDocument = { duplicate: () => duplicate, mode: 2 };
    class MockActionDescriptor { putEnumerated(): void {} }
    const execution = await runCollector("color_threshold_value", {
        __dcctoolArguments: { channel: 5 },
        app: { documents: [psDocument], activeDocument: psDocument },
        ActionDescriptor: MockActionDescriptor,
        charIDToTypeID: (value: string) => value,
        DialogModes: { NO: 3 },
        DocumentMode: {
            BITMAP: 5, CMYK: 3, DUOTONE: 8, GRAYSCALE: 1, INDEXEDCOLOR: 6,
            LAB: 4, MULTICHANNEL: 7, RGB: 2,
        },
        executeAction: () => { throw new Error("HSBHSL unavailable"); },
        SaveOptions: { DONOTSAVECHANGES: 0 },
    });
    const actual = JSON.parse(execution.result).actual;
    assert.deepEqual(actual, { channel: 5, histograms: [], mode: 2, readState: "hsbUnavailable" });
    assert.equal(duplicateClosed, true);
    assert.equal((execution.runtime.app as { activeDocument: unknown }).activeDocument, psDocument);
});

test("C16 accepts only case-insensitive TGA extensions and closes the binary file", async () => {
    const fileCalls: Array<{ path: string; encoding: string; mode: string; position: number; origin: number }> = [];
    let closeCount = 0;
    const psDocument = { fullName: "C:/audit/asset.TgA", name: "asset.TgA", path: "C:/audit" };
    function MockFile(path: string) {
        return {
            encoding: "",
            close() { closeCount += 1; },
            open(mode: string) {
                fileCalls.push({ path, encoding: this.encoding, mode, position: -1, origin: -1 });
                return true;
            },
            read(characters: number) { return characters === 1 ? String.fromCharCode(10) : ""; },
            seek(position: number, origin: number) {
                fileCalls[fileCalls.length - 1].position = position;
                fileCalls[fileCalls.length - 1].origin = origin;
                return true;
            },
        };
    }
    const first = await runCollector("is_tga_rle", {
        app: { documents: [psDocument], activeDocument: psDocument },
        File: MockFile,
    });
    const second = await runCollector("is_tga_rle", {
        app: { documents: [psDocument], activeDocument: psDocument },
        File: MockFile,
    });

    assert.equal(first.result, second.result);
    assert.deepEqual(JSON.parse(first.result), {
        actual: { extension: "TgA", readState: "ok", typeCode: 10 },
        evidence: [{
            details: { extension: "TgA", readState: "ok" },
            kind: "fact",
            source: "TGA.header.imageType",
            value: 10,
        }],
    });
    assert.deepEqual(fileCalls, [
        { path: "C:/audit/asset.TgA", encoding: "BINARY", mode: "r", position: 2, origin: 0 },
        { path: "C:/audit/asset.TgA", encoding: "BINARY", mode: "r", position: 2, origin: 0 },
    ]);
    assert.equal(closeCount, 2);
});

test("C16 rejects literal pipe characters without opening a file", async () => {
    for (const extension of ["|GA", "T|A", "TG|"]) {
        const psDocument = {
            fullName: `C:/audit/asset.${extension}`,
            name: `asset.${extension}`,
            path: "C:/audit",
        };
        const execution = await runCollector("is_tga_rle", {
            app: { documents: [psDocument], activeDocument: psDocument },
            File: function UnexpectedFileOpen() { throw new Error("non-TGA file must not be opened"); },
        });
        assert.deepEqual(JSON.parse(execution.result), {
            actual: { extension, readState: "notApplicable", typeCode: null },
            evidence: [{
                details: { extension, readState: "notApplicable" },
                kind: "fact",
                source: "TGA.header.imageType",
                value: null,
            }],
        });
    }
});

test("C17 reads its histogram from a disposable duplicate without mutating the source document", async () => {
    let duplicateClosed = false;
    let duplicateDeselected = false;
    let differenceApplied = false;
    let sourceTouched = false;
    const originalLayer = { name: "original" };
    const temporaryLayer = {
        name: "temporary",
        visible: true,
        set blendMode(value: unknown) { differenceApplied = value === "difference"; },
    };
    const histogram = [12, 0, 0];
    const duplicate = {
        activeLayer: temporaryLayer,
        artLayers: [temporaryLayer],
        layerSets: [],
        layers: [temporaryLayer],
        selection: { deselect: () => { duplicateDeselected = true; } },
        get histogram() { return histogram; },
        close: () => { duplicateClosed = true; },
    };
    const psDocument = {
        activeLayer: originalLayer,
        channels: { add: () => { sourceTouched = true; } },
        duplicate: () => duplicate,
        selection: { deselect: () => { sourceTouched = true; } },
    };
    const app = { documents: [psDocument], activeDocument: psDocument };
    class MockDescriptor {
        putBoolean(): void {}
        putDouble(): void {}
        putEnumerated(): void {}
        putInteger(): void {}
        putObject(): void {}
        putReference(): void {}
    }
    class MockReference { putClass(): void {} }
    const execution = await runCollector("is_gray", {
        ActionDescriptor: MockDescriptor,
        ActionReference: MockReference,
        app,
        BlendMode: { DIFFERENCE: "difference" },
        charIDToTypeID: (value: string) => value,
        DialogModes: { NO: 0 },
        ElementPlacement: { PLACEBEFORE: "before" },
        executeAction: () => { duplicate.activeLayer = temporaryLayer; },
        SaveOptions: { DONOTSAVECHANGES: 0 },
        stringIDToTypeID: (value: string) => value,
    });
    const actual = JSON.parse(execution.result).actual as { histogram: number[]; readState: string };
    assert.deepEqual(actual, { histogram, readState: "ok" });
    assert.equal(differenceApplied, true);
    assert.equal(duplicateDeselected, true);
    assert.equal(duplicateClosed, true);
    assert.equal(sourceTouched, false);
    assert.equal((execution.runtime.app as { activeDocument: unknown }).activeDocument, psDocument);
    assert.equal(psDocument.activeLayer, originalLayer);
});

test("C17 failure closes its disposable duplicate and restores the original active document", async () => {
    let duplicateClosed = false;
    let sourceTouched = false;
    const originalLayer = { name: "original" };
    const temporaryLayer = {
        name: "temporary",
        visible: true,
        set blendMode(_value: unknown) { throw new Error("injected blend mode failure"); },
    };
    const duplicate = {
        activeLayer: temporaryLayer,
        artLayers: [temporaryLayer],
        layerSets: [],
        layers: [temporaryLayer],
        selection: { deselect: () => undefined },
        close: () => { duplicateClosed = true; },
    };
    const psDocument = {
        activeLayer: originalLayer,
        channels: { add: () => { sourceTouched = true; } },
        duplicate: () => duplicate,
        selection: { deselect: () => { sourceTouched = true; } },
    };
    const app = { documents: [psDocument], activeDocument: psDocument };
    class MockDescriptor {
        putBoolean(): void {}
        putDouble(): void {}
        putEnumerated(): void {}
        putInteger(): void {}
        putObject(): void {}
        putReference(): void {}
    }
    class MockReference { putClass(): void {} }
    await assert.rejects(async () => runCollector("is_gray", {
        ActionDescriptor: MockDescriptor,
        ActionReference: MockReference,
        app,
        BlendMode: { DIFFERENCE: "difference" },
        charIDToTypeID: (value: string) => value,
        DialogModes: { NO: 0 },
        ElementPlacement: { PLACEBEFORE: "before" },
        executeAction: () => { duplicate.activeLayer = temporaryLayer; },
        SaveOptions: { DONOTSAVECHANGES: 0 },
        stringIDToTypeID: (value: string) => value,
    }), /injected blend mode failure/);
    assert.equal(duplicateClosed, true);
    assert.equal(sourceTouched, false);
    assert.equal(app.activeDocument, psDocument);
    assert.equal(psDocument.activeLayer, originalLayer);
});

test("C18 failure closes its merged duplicate and restores the original active document", async () => {
    let duplicateClosed = false;
    let movePlacement: unknown;
    let moveTarget: unknown;
    const layer = {
        blendMode: "normal",
        duplicate: () => ({
            blendMode: "normal",
            move: (target: unknown, placement: unknown) => {
                moveTarget = target;
                movePlacement = placement;
            },
        }),
    };
    const duplicate = {
        activeLayer: layer,
        artLayers: [layer],
        layerSets: [],
        layers: [layer],
        selection: {
            selectAll: () => undefined,
            fill: () => { throw new Error("injected fill failure"); },
            deselect: () => undefined,
        },
        close: () => { duplicateClosed = true; },
    };
    const original = { duplicate: () => duplicate };
    const app = { documents: [original], activeDocument: original };
    class MockSolidColor { rgb = { red: 0, green: 0, blue: 0 }; }
    await assert.rejects(async () => runCollector("has_transparency_pixel", {
        app,
        BlendMode: { DIFFERENCE: "difference", NORMAL: "normal" },
        ElementPlacement: { PLACEAFTER: "after" },
        SaveOptions: { DONOTSAVECHANGES: 0 },
        SolidColor: MockSolidColor,
    }), /injected fill failure/);
    assert.equal(duplicateClosed, true);
    assert.equal(app.activeDocument, original);
    assert.equal(moveTarget, layer);
    assert.equal(movePlacement, "after");
});
