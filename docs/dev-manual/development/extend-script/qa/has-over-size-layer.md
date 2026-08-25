# C13 has_over_size_layer
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/has_over_size_layer` / `photoshop.qa.has_over_size_layer` |
| Checker | `photoshop.qa.hasOverSizeLayer` |
| Category / Severity / Target | `Layer` / `Error` / `layers` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/has_over_size_layer/has_over_size_layer.jsx) ·
[Metadata](../../../../../extend_script/src/qa/has_over_size_layer/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/has_over_size_layer/rule.json)

## Photoshop API 契约

- `Document.width` / `height` 对应 COM `Document.Width` / `Height`，是只读 `UnitValue`。
- `ArtLayer.bounds` 对应 COM `ArtLayer.Bounds`，返回 `[left, top, right, bottom]` 四个 `UnitValue`。
- 画布和 Bounds 全部经 `UnitValue.as("px")` 规范化；负坐标和超出画布的坐标保持原值，不做裁切。
- T1 递归 `Document/LayerSet.artLayers` 与 `layerSets`；只输出 `ArtLayer.name`、`bounds` 和稳定 `node`。

宿主计算 `layerWidth = right - left`、`layerHeight = bottom - top`，并使用严格大于比较；位置超出画布但
层宽/高未超出的对象不会仅因位置而失败。API 基线：*Photoshop JavaScript Object Reference 2020*
pp.55、90–92；`UnitValue.as()`：*JavaScript Tools Guide CC* p.232。

## 执行负载

Collector 把画布宽高和全部 ArtLayer Bounds 规范化为像素：

```json
{
    "actual": {
        "height": 2048,
        "layers": [
            {
                "bounds": [-10, 0, 2050, 2048],
                "name": "body",
                "node": {}
            }
        ],
        "width": 2048
    },
    "evidence": [
        {
            "details": {"height": 2048, "width": 2048},
            "kind": "fact",
            "source": "Document.artLayers.bounds",
            "value": 1
        }
    ]
}
```

## Checker 判定

对每个 ArtLayer 计算 `right-left` 与 `bottom-top`。任一尺寸严格大于画布对应尺寸时违规；等于画布尺寸通过。
无超尺寸层为 `pass/right`，否则为 `fail/error` 并附带节点。该规则比较尺寸，不直接判断 Bounds 是否越过
画布坐标边界。

Collector 只读。

```powershell
pnpm cli -- build extend_script --path qa/has_over_size_layer
pnpm cli -- check extend_script --path qa/has_over_size_layer --json
```

<!-- END: auto-generated -->
