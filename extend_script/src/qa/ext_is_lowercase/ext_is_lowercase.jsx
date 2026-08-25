// Capability: photoshop.qa.ext_is_lowercase
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"

(function () {
    var psDocument = qaActiveDocument();
    var parts;
    psDocument.fullName;
    parts = qaFileParts(String(psDocument.name));
    return qaResult(parts, [qaFact("Document.name.extension", parts.extension)]);
}());
