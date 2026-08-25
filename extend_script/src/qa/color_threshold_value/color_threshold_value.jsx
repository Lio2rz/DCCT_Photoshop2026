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

function colorThresholdFirstReadableHistogram(psDocument, reader) {
    var output = null;
    var found = false;
    qaForEachContainer(psDocument, [], {
        artLayer: function (layer) {
            if (found) { return; }
            try {
                psDocument.activeLayer = layer;
                output = reader(psDocument);
                found = true;
            } catch (error) {
                output = null;
            }
        },
        layerSet: function () {}
    });
    return found ? output : null;
}

function colorThresholdReadComponent(psDocument, index) {
    var componentChannel = psDocument.componentChannels[index];
    psDocument.activeChannels = [componentChannel];
    return qaHistogramArray(componentChannel.histogram);
}

function colorThresholdReadRgb(psDocument, channel) {
    return colorThresholdFirstReadableHistogram(psDocument, function (currentDocument) {
        var output = [];
        var first = channel === 0 ? 0 : channel - 1;
        var last = channel === 0 ? 2 : first;
        var index;
        for (index = first; index <= last; index += 1) {
            output.push(colorThresholdReadComponent(currentDocument, index));
        }
        return output;
    });
}

function colorThresholdConvertRgbToHsb() {
    var descriptor = new ActionDescriptor();
    var colorSpace = charIDToTypeID("ClrS");
    descriptor.putEnumerated(charIDToTypeID("Inpt"), colorSpace, charIDToTypeID("RGBC"));
    descriptor.putEnumerated(charIDToTypeID("Otpt"), colorSpace, charIDToTypeID("HSBl"));
    executeAction(charIDToTypeID("HsbP"), descriptor, DialogModes.NO);
}

function colorThresholdReadHsb(psDocument, channel) {
    colorThresholdConvertRgbToHsb();
    return colorThresholdFirstReadableHistogram(psDocument, function (currentDocument) {
        // HSBHSL writes H, S, and B into the R, G, and B component channels respectively.
        return [colorThresholdReadComponent(currentDocument, channel === 4 ? 1 : 2)];
    });
}

function colorThresholdReadIsolated(psDocument, channel) {
    var duplicate = null;
    try {
        app.activeDocument = psDocument;
        duplicate = channel <= 3
            ? psDocument.duplicate()
            : psDocument.duplicate(undefined, true);
        app.activeDocument = duplicate;
        duplicate.selection.deselect();
        return channel <= 3
            ? colorThresholdReadRgb(duplicate, channel)
            : colorThresholdReadHsb(duplicate, channel);
    } finally {
        try {
            if (duplicate !== null) {
                duplicate.close(SaveOptions.DONOTSAVECHANGES);
            }
        } finally {
            app.activeDocument = psDocument;
        }
    }
}

(function () {
    var psDocument = qaActiveDocument();
    var parameters = colorThresholdArguments();
    var channel = Number(parameters.channel);
    var histograms = null;
    var readState = "ok";
    if (colorThresholdDocumentMode(psDocument.mode) !== 2) {
        readState = "notRgb";
    } else if (channel < 0 || channel > 5 || isNaN(channel)) {
        readState = "parameterMissing";
    } else if (channel <= 3) {
        try {
            histograms = colorThresholdReadIsolated(psDocument, channel);
            if (histograms === null) { readState = "noReadableLayer"; }
        } catch (error) {
            readState = "noReadableLayer";
            histograms = null;
        }
    } else {
        try {
            histograms = colorThresholdReadIsolated(psDocument, channel);
            if (histograms === null) { readState = "noReadableLayer"; }
        } catch (error) {
            readState = "hsbUnavailable";
            histograms = null;
        }
    }
    return qaResult(
        {
            channel: isNaN(channel) ? null : channel,
            histograms: histograms === null ? [] : histograms,
            mode: colorThresholdDocumentMode(psDocument.mode),
            readState: readState
        },
        [qaFact("Document.componentChannels.histogram", readState, null, {
            channel: isNaN(channel) ? null : channel,
            histogramCount: histograms === null ? 0 : histograms.length
        })]
    );
}());
