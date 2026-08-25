// Capability: photoshop.qa.color_mode_check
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

    var psDocument = qaActiveDocument();
    var bits = bitsPerChannel(psDocument.bitsPerChannel);
    var mode = documentMode(psDocument.mode);
    return qaResult(
        { bitsPerChannel: bits, mode: mode },
        [qaFact("Document.mode", mode), qaFact("Document.bitsPerChannel", bits, "bits")]
    );
}());
