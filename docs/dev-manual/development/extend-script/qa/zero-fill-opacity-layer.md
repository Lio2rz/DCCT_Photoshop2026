# C14 zero_fill_opacity_layer
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/zero_fill_opacity_layer` / `photoshop.qa.zero_fill_opacity_layer` |
| Checker | `photoshop.qa.zeroFillOpacityLayer` |
| Category / Severity / Target | `Layer` / `Error` / `layers` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/zero_fill_opacity_layer/zero_fill_opacity_layer.jsx) ·
[Metadata](../../../../../extend_script/src/qa/zero_fill_opacity_layer/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/zero_fill_opacity_layer/rule.json)

## Photoshop API 契约

- `ArtLayer.opacity` 对应 COM `ArtLayer.Opacity`，是 0.0–100.0 的读写百分比；Collector 只读。
- `ArtLayer.fillOpacity` 对应 COM `ArtLayer.FillOpacity`，是 0.0–100.0 的读写内部不透明度。
- `LayerSet.opacity` 对应 COM `LayerSet.Opacity`，是 0.0–100.0 的读写群组主不透明度。
- T1 同时输出两种对象：ArtLayer 记录含 `opacity` 与 `fillOpacity`，LayerSet 记录只含 `opacity`；
  不为群组伪造不存在于需求契约中的 `fillOpacity`。
- `name` 仅用于展示，节点身份仍使用 0-based 容器路径和同类索引。

API 基线：*Photoshop JavaScript Object Reference 2020* 的 ArtLayer（pp.55–56）与 LayerSet（p.131）。
精确零值比较由 Node Checker 执行，Collector 不修改不透明度。

## 执行负载

Collector 使用 T1 同时访问 ArtLayer 与 LayerSet。ArtLayer 返回 opacity 和 fillOpacity；LayerSet 没有参与判定的
fillOpacity，因此固定为 null：

```json
{
    "actual": {
        "layers": [
            {
                "fillOpacity": 0,
                "name": "body",
                "node": {},
                "objectType": "artLayer",
                "opacity": 100
            },
            {
                "fillOpacity": null,
                "name": "group",
                "node": {},
                "objectType": "layerSet",
                "opacity": 100
            }
        ]
    },
    "evidence": [
        {"kind": "fact", "source": "Document.layerTree.opacity", "value": 2}
    ]
}
```

## Checker 判定

- ArtLayer：`fillOpacity == 0` 或 `opacity == 0` 即违规。
- LayerSet：仅 `opacity == 0` 时违规。

无完全透明对象为 `pass/right`；存在时为 `fail/error` 并返回名称和节点。Collector 只读，不删除或调整对象。

```powershell
pnpm cli -- build extend_script --path qa/zero_fill_opacity_layer
pnpm cli -- check extend_script --path qa/zero_fill_opacity_layer --json
```

<!-- END: auto-generated -->
