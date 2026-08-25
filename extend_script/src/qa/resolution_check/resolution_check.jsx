// Capability: photoshop.qa.resolution_check
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"

(function () {
    var psDocument = qaActiveDocument();
    var height = qaPixel(psDocument.height);
    var width = qaPixel(psDocument.width);
    return qaResult(
        { height: height, width: width },
        [qaFact("Document.height", height, "px"), qaFact("Document.width", width, "px")]
    );
}());
