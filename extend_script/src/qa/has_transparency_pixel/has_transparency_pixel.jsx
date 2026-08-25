// Capability: photoshop.qa.has_transparency_pixel
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"
#include "../_shared/layer_tree.jsxinc"
#include "../_shared/histogram.jsxinc"

function transparencySolidColor(red, green, blue) {
    var color = new SolidColor();
    color.rgb.red = red;
    color.rgb.green = green;
    color.rgb.blue = blue;
    return color;
}

(function () {
    var original = qaActiveDocument();
    var duplicate = null;
    var output = [];
    var colors = [[255, 255, 255], [0, 0, 0], [255, 0, 0], [0, 255, 0], [0, 0, 255]];
    var readState = "ok";
    var baseLayer;
    var differenceLayer;
    var fillLayer;
    var histogram;
    var index;
    try {
        duplicate = original.duplicate(undefined, true);
        app.activeDocument = duplicate;
        duplicate.activeLayer = duplicate.layers[0];
        try { duplicate.activeLayer.isBackgroundLayer = false; } catch (ignoreBackground) {}
        baseLayer = duplicate.activeLayer;
        differenceLayer = baseLayer.duplicate();
        differenceLayer.blendMode = BlendMode.DIFFERENCE;
        fillLayer = baseLayer.duplicate();
        fillLayer.blendMode = BlendMode.NORMAL;
        fillLayer.move(baseLayer, ElementPlacement.PLACEAFTER);
        for (index = 0; index < colors.length; index += 1) {
            duplicate.selection.selectAll();
            duplicate.activeLayer = fillLayer;
            duplicate.selection.fill(
                transparencySolidColor(colors[index][0], colors[index][1], colors[index][2])
            );
            duplicate.selection.deselect();
            histogram = qaFirstReadableHistogram(duplicate, function (currentDocument) {
                return qaHistogramArray(currentDocument.histogram);
            });
            if (histogram === null) {
                readState = "noReadableLayer";
                break;
            }
            output.push(histogram);
        }
    } finally {
        if (duplicate !== null) {
            try { duplicate.close(SaveOptions.DONOTSAVECHANGES); } catch (ignoreDuplicate) {}
        }
        app.activeDocument = original;
    }
    return qaResult(
        { histograms: output, readState: readState },
        [qaFact("Document.compositeHistogram", readState, null, { histogramCount: output.length })]
    );
}());
