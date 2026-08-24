// Capability: photoshop.qa.total_layers
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"

(function () {
    return qaResult({ topLevelCount: Number(qaActiveDocument().layers.length) }, []);
}());
