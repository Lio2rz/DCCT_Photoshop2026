// Capability: photoshop.qa.naming_with_space
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"

(function () {
    var parts = qaFileParts(String(qaActiveDocument().name));
    return qaResult(parts, [qaFact("Document.name.stem", parts.stem)]);
}());
