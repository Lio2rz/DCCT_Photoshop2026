// Capability: photoshop.qa.zero_fill_opacity_layer
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"
#include "../_shared/layer_tree.jsxinc"

(function () {
    var output = [];
    qaForEachContainer(qaActiveDocument(), [], {
        artLayer: function (layer, node) {
            output.push({
                fillOpacity: Number(layer.fillOpacity),
                name: String(layer.name),
                node: node,
                objectType: "artLayer",
                opacity: Number(layer.opacity)
            });
        },
        layerSet: function (layer, node) {
            output.push({
                fillOpacity: null,
                name: String(layer.name),
                node: node,
                objectType: "layerSet",
                opacity: Number(layer.opacity)
            });
        }
    });
    return qaResult({ layers: output }, [qaFact("Document.layerTree.opacity", output.length)]);
}());
