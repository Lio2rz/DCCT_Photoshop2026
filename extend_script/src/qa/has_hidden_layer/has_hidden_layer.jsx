// Capability: photoshop.qa.has_hidden_layer
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"
#include "../_shared/layer_tree.jsxinc"

(function () {
    var output = [];
    qaForEachContainer(qaActiveDocument(), [], {
        artLayer: function (layer, node) {
            output.push({ name: String(layer.name), node: node, visible: Boolean(layer.visible) });
        },
        layerSet: function () {}
    });
    return qaResult({ layers: output }, [qaFact("Document.artLayers.visible", output.length)]);
}());
