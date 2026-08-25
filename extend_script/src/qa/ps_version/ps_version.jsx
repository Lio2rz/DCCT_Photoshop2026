// Capability: photoshop.qa.ps_version
#target photoshop
#include "../_shared/collector_result.jsxinc"

(function () {
    var version = String(app.version);
    return qaResult(
        { majorVersion: Number(version.split(".")[0]), version: version },
        [qaFact("Application.version", version)]
    );
}());
