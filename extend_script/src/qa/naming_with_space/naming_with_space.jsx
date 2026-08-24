// Capability: photoshop.qa.naming_with_space
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"

(function () {
    return qaResult(qaFileParts(String(qaActiveDocument().name)), []);
}());
