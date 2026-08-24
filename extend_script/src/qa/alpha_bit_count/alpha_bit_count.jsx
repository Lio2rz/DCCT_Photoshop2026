// Capability: photoshop.qa.alpha_bit_count
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"

(function () {
    function bitsPerChannel(value) {
        if (value === BitsPerChannelType.ONE) { return 1; }
        if (value === BitsPerChannelType.EIGHT) { return 8; }
        if (value === BitsPerChannelType.SIXTEEN) { return 16; }
        if (value === BitsPerChannelType.THIRTYTWO) { return 32; }
        return Number(value);
    }

    var psDocument = qaActiveDocument();
    return qaResult({
        bitsPerChannel: bitsPerChannel(psDocument.bitsPerChannel),
        channelCount: Number(psDocument.channels.length)
    }, []);
}());
