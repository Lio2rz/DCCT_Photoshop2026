// Capability: photoshop.qa.is_gray
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"
#include "../_shared/layer_tree.jsxinc"
#include "../_shared/histogram.jsxinc"

function grayCreateBlackWhiteAdjustment() {
    // Fixed ScriptListener descriptor for a Black & White adjustment layer; do not use UXP batchPlay IDs.
    var make = new ActionDescriptor();
    var reference = new ActionReference();
    var using = new ActionDescriptor();
    var adjustment = new ActionDescriptor();
    var tintColor = new ActionDescriptor();
    reference.putClass(stringIDToTypeID("adjustmentLayer"));
    make.putReference(charIDToTypeID("null"), reference);
    adjustment.putEnumerated(
        stringIDToTypeID("presetKind"),
        stringIDToTypeID("presetKindType"),
        stringIDToTypeID("presetKindCustom")
    );
    adjustment.putInteger(charIDToTypeID("Rd  "), 100);
    adjustment.putInteger(charIDToTypeID("Yllw"), 100);
    adjustment.putInteger(charIDToTypeID("Grn "), 100);
    adjustment.putInteger(charIDToTypeID("Cyn "), 0);
    adjustment.putInteger(charIDToTypeID("Bl  "), 0);
    adjustment.putInteger(charIDToTypeID("Mgnt"), 0);
    adjustment.putBoolean(stringIDToTypeID("useTint"), false);
    tintColor.putDouble(charIDToTypeID("Rd  "), 225);
    tintColor.putDouble(charIDToTypeID("Grn "), 211);
    tintColor.putDouble(charIDToTypeID("Bl  "), 179);
    adjustment.putObject(stringIDToTypeID("tintColor"), charIDToTypeID("RGBC"), tintColor);
    using.putObject(charIDToTypeID("Type"), stringIDToTypeID("blackAndWhite"), adjustment);
    make.putObject(charIDToTypeID("Usng"), stringIDToTypeID("adjustmentLayer"), using);
    executeAction(charIDToTypeID("Mk  "), make, DialogModes.NO);
    return app.activeDocument.activeLayer;
}

function grayReadHistogramInDuplicate(psDocument) {
    var inspectionDocument = null;
    var temporaryLayer = null;
    var histogram = null;
    try {
        app.activeDocument = psDocument;
        inspectionDocument = psDocument.duplicate();
        app.activeDocument = inspectionDocument;
        inspectionDocument.selection.deselect();
        temporaryLayer = grayCreateBlackWhiteAdjustment();
        if (inspectionDocument.layers[0] !== temporaryLayer) {
            temporaryLayer.move(inspectionDocument.layers[0], ElementPlacement.PLACEBEFORE);
        }
        temporaryLayer.blendMode = BlendMode.DIFFERENCE;
        histogram = qaFirstReadableHistogram(inspectionDocument, function (currentDocument) {
            return qaHistogramArray(currentDocument.histogram);
        });
        return histogram;
    } finally {
        try {
            if (inspectionDocument !== null) {
                app.activeDocument = inspectionDocument;
                inspectionDocument.close(SaveOptions.DONOTSAVECHANGES);
            }
        } finally {
            app.activeDocument = psDocument;
        }
    }
}

(function () {
    var psDocument = qaActiveDocument();
    var histogram = grayReadHistogramInDuplicate(psDocument);
    var readState = histogram === null ? "noReadableLayer" : "ok";
    return qaResult(
        { histogram: histogram === null ? [] : histogram, readState: readState },
        [qaFact("Document.histogram", readState, null, { binCount: histogram === null ? 0 : histogram.length })]
    );
}());
