// Capability: photoshop.qa.has_over_size_layer
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"
#include "../_shared/layer_tree.jsxinc"

(function () {
    var psDocument = qaActiveDocument();
    var output = [];
    var height = qaPixel(psDocument.height);
    var width = qaPixel(psDocument.width);
    qaForEachContainer(psDocument, [], {
        artLayer: function (layer, node) {
            var bounds = layer.bounds;
            output.push({
                bounds: [qaPixel(bounds[0]), qaPixel(bounds[1]), qaPixel(bounds[2]), qaPixel(bounds[3])],
                name: String(layer.name),
                node: node
            });
        },
        layerSet: function () {}
    });
    return qaResult(
        { height: height, layers: output, width: width },
        [qaFact("Document.artLayers.bounds", output.length, null, { height: height, width: width })]
    );
}());
