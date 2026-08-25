// Capability: photoshop.qa.total_layers
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"

(function () {
    var topLevelCount = Number(qaActiveDocument().layers.length);
    return qaResult({ topLevelCount: topLevelCount }, [qaFact("Document.layers.length", topLevelCount)]);
}());
