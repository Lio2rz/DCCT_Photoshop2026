// Capability: photoshop.qa.alpha_bit_count
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"

(function () {
    function documentMode(value) {
        if (value === DocumentMode.GRAYSCALE) { return 1; }
        if (value === DocumentMode.RGB) { return 2; }
        if (value === DocumentMode.CMYK) { return 3; }
        if (value === DocumentMode.LAB) { return 4; }
        if (value === DocumentMode.BITMAP) { return 5; }
        if (value === DocumentMode.INDEXEDCOLOR) { return 6; }
        if (value === DocumentMode.MULTICHANNEL) { return 7; }
        if (value === DocumentMode.DUOTONE) { return 8; }
        return Number(value);
    }

    function bitsPerChannel(value) {
        if (value === BitsPerChannelType.ONE) { return 1; }
        if (value === BitsPerChannelType.EIGHT) { return 8; }
        if (value === BitsPerChannelType.SIXTEEN) { return 16; }
        if (value === BitsPerChannelType.THIRTYTWO) { return 32; }
        return Number(value);
    }

    function channelKind(value) {
        if (value === ChannelType.COMPONENT) { return "component"; }
        if (value === ChannelType.MASKEDAREA) { return "maskedArea"; }
        if (value === ChannelType.SELECTEDAREA) { return "selectedArea"; }
        if (value === ChannelType.SPOTCOLOR) { return "spotColor"; }
        return "unknown";
    }

    var psDocument = qaActiveDocument();
    var channelCount = Number(psDocument.channels.length);
    var channelKinds = [];
    var componentChannelCount = 0;
    var alphaChannelCount = 0;
    var spotChannelCount = 0;
    var unknownChannelCount = 0;
    var bits = bitsPerChannel(psDocument.bitsPerChannel);
    var mode = documentMode(psDocument.mode);
    var index;
    var kind;
    for (index = 0; index < channelCount; index += 1) {
        kind = channelKind(psDocument.channels[index].kind);
        channelKinds.push(kind);
        if (kind === "component") {
            componentChannelCount += 1;
        } else if (kind === "maskedArea" || kind === "selectedArea") {
            alphaChannelCount += 1;
        } else if (kind === "spotColor") {
            spotChannelCount += 1;
        } else {
            unknownChannelCount += 1;
        }
    }
    return qaResult({
        alphaChannelCount: alphaChannelCount,
        bitsPerChannel: bits,
        channelCount: channelCount,
        channelKinds: channelKinds,
        componentChannelCount: componentChannelCount,
        mode: mode,
        spotChannelCount: spotChannelCount,
        unknownChannelCount: unknownChannelCount
    }, [
        qaFact("Document.bitsPerChannel", bits, "bits"),
        qaFact("Document.channels", channelCount, null, {
            alphaChannelCount: alphaChannelCount,
            componentChannelCount: componentChannelCount,
            mode: mode,
            spotChannelCount: spotChannelCount,
            unknownChannelCount: unknownChannelCount
        })
    ]);
}());
