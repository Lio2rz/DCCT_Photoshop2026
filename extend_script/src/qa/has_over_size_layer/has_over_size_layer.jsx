// Capability: photoshop.qa.has_over_size_layer
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"
#include "../_shared/layer_tree.jsxinc"

(function () {
    var psDocument = qaActiveDocument();
    var output = [];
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
    return qaResult({
        height: qaPixel(psDocument.height),
        layers: output,
        width: qaPixel(psDocument.width)
    }, []);
}());
