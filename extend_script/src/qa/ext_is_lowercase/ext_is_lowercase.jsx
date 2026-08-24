// Capability: photoshop.qa.ext_is_lowercase
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"

(function () {
    var psDocument = qaActiveDocument();
    psDocument.fullName;
    return qaResult(qaFileParts(String(psDocument.name)), []);
}());
