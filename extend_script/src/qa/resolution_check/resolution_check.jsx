// Capability: photoshop.qa.resolution_check
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"

(function () {
    var psDocument = qaActiveDocument();
    return qaResult({ height: qaPixel(psDocument.height), width: qaPixel(psDocument.width) }, []);
}());
