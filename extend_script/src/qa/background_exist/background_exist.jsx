// Capability: photoshop.qa.background_exist
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"
#include "../_shared/layer_tree.jsxinc"

(function () {
    var psDocument = qaActiveDocument();
    var backgroundLayer = null;
    var actual;
    try {
        backgroundLayer = psDocument.backgroundLayer;
    } catch (ignore) {
        backgroundLayer = null;
    }
    if (backgroundLayer !== null) {
        actual = {
            exists: true,
            name: String(backgroundLayer.name),
            node: qaNode([], "artLayer", Number(psDocument.artLayers.length) - 1, backgroundLayer.name)
        };
    } else {
        actual = { exists: false, name: null, node: null };
    }
    return qaResult(actual, [qaFact("Document.backgroundLayer", actual.exists, null, { name: actual.name })]);
}());
