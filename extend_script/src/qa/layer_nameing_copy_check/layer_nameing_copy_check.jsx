// Capability: photoshop.qa.layer_nameing_copy_check
#target photoshop
#include "../_shared/collector_result.jsxinc"
#include "../_shared/document.jsxinc"
#include "../_shared/layer_tree.jsxinc"

(function () {
    function collectContainerRecords(container, path, output) {
        var artNames = [];
        var setNames = [];
        var index;
        for (index = 0; index < container.artLayers.length; index += 1) {
            artNames.push({
                name: String(container.artLayers[index].name),
                node: qaNode(path, "artLayer", index, container.artLayers[index].name)
            });
        }
        for (index = 0; index < container.layerSets.length; index += 1) {
            setNames.push({
                name: String(container.layerSets[index].name),
                node: qaNode(path, "layerSet", index, container.layerSets[index].name)
            });
        }
        output.push({ artLayers: artNames, containerPath: qaPathCopy(path), layerSets: setNames });
        for (index = 0; index < container.layerSets.length; index += 1) {
            collectContainerRecords(container.layerSets[index], path.concat([index]), output);
        }
    }

    var output = [];
    collectContainerRecords(qaActiveDocument(), [], output);
    return qaResult({ containers: output }, [qaFact("Document.layerTree.containers", output.length)]);
}());
