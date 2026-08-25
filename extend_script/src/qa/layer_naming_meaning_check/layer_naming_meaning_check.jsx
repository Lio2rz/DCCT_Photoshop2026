// Capability: photoshop.qa.layer_naming_meaning_check
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"
#include "../_shared/layer_tree.jsxinc"

(function () {
    var output = [];
    qaForEachContainer(qaActiveDocument(), [], {
        artLayer: function (layer, node) {
            output.push({ name: String(layer.name), node: node });
        },
        layerSet: function (layer, node) {
            output.push({ name: String(layer.name), node: node });
        }
    });
    return qaResult(output, [qaFact("Document.layerTree.names", output.length)]);
}());
