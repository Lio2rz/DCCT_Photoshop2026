// Capability: photoshop.qa.color_threshold_value
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"
#include "../_shared/layer_tree.jsxinc"
#include "../_shared/histogram.jsxinc"

function colorThresholdArguments() {
    if (typeof __dcctoolArguments === "object" && __dcctoolArguments !== null) {
        return __dcctoolArguments;
    }
    return {};
}

function colorThresholdDocumentMode(value) {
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

function colorThresholdCaptureState(psDocument) {
    var selectionChannel = null;
    var hasSelection = false;
    try {
        psDocument.selection.bounds;
        selectionChannel = psDocument.channels.add();
        psDocument.selection.store(selectionChannel);
        hasSelection = true;
    } catch (error) {
        if (selectionChannel !== null) {
            try { selectionChannel.remove(); } catch (ignore) {}
            selectionChannel = null;
        }
    }
    return {
        activeLayer: psDocument.activeLayer,
        hasSelection: hasSelection,
        selectionChannel: selectionChannel
    };
}

function colorThresholdRestoreState(psDocument, state) {
    app.activeDocument = psDocument;
    try {
        if (state.hasSelection && state.selectionChannel !== null) {
            psDocument.selection.load(state.selectionChannel);
        } else {
            psDocument.selection.deselect();
        }
    } finally {
        if (state.selectionChannel !== null) {
            try { state.selectionChannel.remove(); } catch (ignore) {}
        }
        try { psDocument.activeLayer = state.activeLayer; } catch (ignoreLayer) {}
    }
}

function colorThresholdReadRgb(psDocument, channel) {
    return qaFirstReadableHistogram(psDocument, function (currentDocument) {
        var output = [];
        var first = channel === 0 ? 0 : channel - 1;
        var last = channel === 0 ? 2 : first;
        var index;
        for (index = first; index <= last; index += 1) {
            output.push(qaHistogramArray(currentDocument.channels[index].histogram));
        }
        return output;
    });
}

function colorThresholdReadHsb(psDocument, channel) {
    var duplicate = null;
    var temporaryLayer = null;
    try {
        app.activeDocument = psDocument;
        duplicate = psDocument.duplicate();
        duplicate.mergeVisibleLayers();
        duplicate.activeLayer.copy();
        duplicate.close(SaveOptions.DONOTSAVECHANGES);
        duplicate = null;
        app.activeDocument = psDocument;
        temporaryLayer = psDocument.paste();
        // Adobe Photoshop JavaScript Reference 2020, Appendix A: HSBHSL event = 'HsbP'.
        executeAction(charIDToTypeID("HsbP"), undefined, DialogModes.NO);
        return qaFirstReadableHistogram(psDocument, function (currentDocument) {
            return [qaHistogramArray(currentDocument.channels[channel === 4 ? 1 : 2].histogram)];
        });
    } finally {
        if (duplicate !== null) {
            try { duplicate.close(SaveOptions.DONOTSAVECHANGES); } catch (ignoreDuplicate) {}
        }
        app.activeDocument = psDocument;
        if (temporaryLayer !== null) {
            try { temporaryLayer.remove(); } catch (ignoreLayer) {}
        }
    }
}

(function () {
    var psDocument = qaActiveDocument();
    var parameters = colorThresholdArguments();
    var channel = Number(parameters.channel);
    var state = colorThresholdCaptureState(psDocument);
    var histograms = null;
    var readState = "ok";
    try {
        psDocument.selection.deselect();
        if (colorThresholdDocumentMode(psDocument.mode) !== 2) {
            readState = "notRgb";
        } else if (channel < 0 || channel > 5 || isNaN(channel)) {
            readState = "parameterMissing";
        } else if (channel <= 3) {
            histograms = colorThresholdReadRgb(psDocument, channel);
            if (histograms === null) { readState = "noReadableLayer"; }
        } else {
            try {
                histograms = colorThresholdReadHsb(psDocument, channel);
                if (histograms === null) { readState = "noReadableLayer"; }
            } catch (error) {
                readState = "hsbUnavailable";
                histograms = null;
            }
        }
    } finally {
        colorThresholdRestoreState(psDocument, state);
    }
    return qaResult({
        channel: isNaN(channel) ? null : channel,
        histograms: histograms === null ? [] : histograms,
        mode: colorThresholdDocumentMode(psDocument.mode),
        readState: readState
    }, []);
}());
