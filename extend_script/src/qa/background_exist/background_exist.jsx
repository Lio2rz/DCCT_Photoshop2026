// Capability: photoshop.qa.background_exist
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"
#include "../_shared/layer_tree.jsxinc"

(function () {
    var psDocument = qaActiveDocument();
    var actual;
    try {
        actual = {
            exists: true,
            name: String(psDocument.backgroundLayer.name),
            node: qaNode([], "artLayer", Number(psDocument.artLayers.length) - 1, psDocument.backgroundLayer.name)
        };
    } catch (error) {
        actual = { exists: false, name: null, node: null };
    }
    return qaResult(actual, []);
}());
