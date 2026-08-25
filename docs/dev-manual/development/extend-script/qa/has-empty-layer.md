# C11 has_empty_layer
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/has_empty_layer` / `photoshop.qa.has_empty_layer` |
| Checker | `photoshop.qa.hasEmptyLayer` |
| Category / Severity / Target | `Layer` / `Error` / `layers` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/has_empty_layer/has_empty_layer.jsx) ·
[Metadata](../../../../../extend_script/src/qa/has_empty_layer/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/has_empty_layer/rule.json)

## Photoshop API 契约

- T1 通过 `Document/LayerSet.artLayers` 与 `layerSets` 递归，但本项只为 `ArtLayer` 生成记录。
- `ArtLayer.bounds` 对应 COM `ArtLayer.Bounds`，是只读的四元素 `UnitValue` 数组，顺序为
  `[left, top, right, bottom]`。
- 每个边界值经 ExtendScript `UnitValue.as("px")` 转成像素数；该转换不依赖当前 RulerUnits。
- `ArtLayer.name` 对应 COM `ArtLayer.Name`，只用于结果文案；稳定身份来自 `node`。

API 基线：*Photoshop JavaScript Object Reference 2020* pp.55–56；`UnitValue.as()`：
*JavaScript Tools Guide CC* p.232。

## 执行负载

Collector 使用 T1 访问所有 ArtLayer，不采集 LayerSet Bounds。每个 UnitValue Bounds 都转为像素数：

```json
{
    "actual": {
        "layers": [
            {
                "bounds": [0, 0, 512, 512],
                "name": "body",
                "node": {}
            }
        ]
    },
    "evidence": [
        {"kind": "fact", "source": "Document.artLayers.bounds", "value": 1}
    ]
}
```

实际节点包含完整稳定路径。

## Checker 判定

Bounds 按 `[left, top, right, bottom]` 读取，并计算：

```text
width = right - left
height = bottom - top
empty = width <= 0 or height <= 0
```

因此 `[-10,0,0,10]` 是位于画布左侧但具有 10×10 面积的非空层；`[5,5,5,10]` 则是零宽空层。
无空层为 `pass/right`，否则为 `fail/error` 并附带节点。

Collector 只读，不删除空图层。

```powershell
pnpm cli -- build extend_script --path qa/has_empty_layer
pnpm cli -- check extend_script --path qa/has_empty_layer --json
```

<!-- END: auto-generated -->
