// Capability: photoshop.qa.is_gray
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"
#include "../_shared/layer_tree.jsxinc"
#include "../_shared/histogram.jsxinc"

function grayCaptureState(psDocument) {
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

function grayRestoreState(psDocument, state) {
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

function grayCreateBlackWhiteAdjustment() {
    // Fixed ScriptListener descriptor for a Black & White adjustment layer; do not use UXP batchPlay IDs.
    var make = new ActionDescriptor();
    var reference = new ActionReference();
    var using = new ActionDescriptor();
    var adjustment = new ActionDescriptor();
    reference.putClass(stringIDToTypeID("adjustmentLayer"));
    make.putReference(charIDToTypeID("null"), reference);
    adjustment.putInteger(charIDToTypeID("Rd  "), 100);
    adjustment.putInteger(charIDToTypeID("Yllw"), 100);
    adjustment.putInteger(charIDToTypeID("Grn "), 100);
    adjustment.putInteger(charIDToTypeID("Cyn "), 0);
    adjustment.putInteger(charIDToTypeID("Bl  "), 0);
    adjustment.putInteger(charIDToTypeID("Mgnt"), 0);
    adjustment.putBoolean(stringIDToTypeID("useTint"), false);
    using.putObject(charIDToTypeID("Type"), stringIDToTypeID("blackAndWhite"), adjustment);
    make.putObject(charIDToTypeID("Usng"), stringIDToTypeID("adjustmentLayer"), using);
    executeAction(charIDToTypeID("Mk  "), make, DialogModes.NO);
    return app.activeDocument.activeLayer;
}

(function () {
    var psDocument = qaActiveDocument();
    var state = grayCaptureState(psDocument);
    var temporaryLayer = null;
    var histogram = null;
    var readState = "ok";
    try {
        psDocument.selection.deselect();
        temporaryLayer = grayCreateBlackWhiteAdjustment();
        if (psDocument.layers[0] !== temporaryLayer) {
            temporaryLayer.move(psDocument.layers[0], ElementPlacement.PLACEBEFORE);
        }
        temporaryLayer.blendMode = BlendMode.DIFFERENCE;
        histogram = qaFirstReadableHistogram(psDocument, function (currentDocument) {
            return qaHistogramArray(currentDocument.histogram);
        });
        if (histogram === null) { readState = "noReadableLayer"; }
    } finally {
        if (temporaryLayer !== null) {
            try { temporaryLayer.remove(); } catch (ignoreLayer) {}
        }
        grayRestoreState(psDocument, state);
    }
    return qaResult({ histogram: histogram === null ? [] : histogram, readState: readState }, []);
}());
