// Capability: photoshop.qa.is_tga_rle
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"

(function () {
    var psDocument = qaActiveDocument();
    var parts;
    var file;
    var character;
    var readState = "notApplicable";
    var typeCode = null;
    psDocument.fullName;
    parts = qaFileParts(String(psDocument.name));
    if (/^tga$/i.test(parts.extension)) {
        file = new File(psDocument.path + "/" + psDocument.name);
        file.encoding = "BINARY";
        if (!file.open("r")) {
            readState = "openError";
        } else {
            try {
                file.seek(2, 0);
                character = file.read(1);
                if (character.length === 1) {
                    typeCode = character.charCodeAt(0);
                    readState = "ok";
                } else {
                    readState = "readError";
                }
            } finally {
                file.close();
            }
        }
    }
    return qaResult(
        { extension: parts.extension, readState: readState, typeCode: typeCode },
        [qaFact("TGA.header.imageType", typeCode, null, { extension: parts.extension, readState: readState })]
    );
}());
