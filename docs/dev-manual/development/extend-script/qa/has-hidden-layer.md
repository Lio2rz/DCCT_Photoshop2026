# C12 has_hidden_layer
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/has_hidden_layer` / `photoshop.qa.has_hidden_layer` |
| Checker | `photoshop.qa.hasHiddenLayer` |
| Category / Severity / Target | `Layer` / `Error` / `layers` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/has_hidden_layer/has_hidden_layer.jsx) ·
[Metadata](../../../../../extend_script/src/qa/has_hidden_layer/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/has_hidden_layer/rule.json)

## Photoshop API 契约

- T1 使用 `Document/LayerSet.artLayers` 与 `layerSets` 枚举完整树，但只检查 `ArtLayer`。
- `ArtLayer.visible` 对应 COM `ArtLayer.Visible`，是读写布尔值；Collector 只读，不会临时显示隐藏层。
- `ArtLayer.name` 对应 COM `ArtLayer.Name`，用于展示；`node` 使用容器路径、对象类型和同类索引。
- 父 `LayerSet.visible` 不在本项负载中，因此本项判断的是 ArtLayer 自身的 `visible` 标志，而不是最终合成
  可见性。群组隐藏由需求范围排除。

API 基线：*Photoshop JavaScript Object Reference 2020* 的 ArtLayer（p.56）和 LayerSet 集合
（p.131）。`visible !== true` 的违规判定发生在 Node Checker。

## 执行负载

Collector 使用 T1 访问全部 ArtLayer，并把 `Layer.Visible` 规范化为布尔值：

```json
{
    "actual": {
        "layers": [
            {
                "name": "body",
                "node": {},
                "visible": true
            }
        ]
    },
    "evidence": [
        {"kind": "fact", "source": "Document.artLayers.visible", "value": 1}
    ]
}
```

## Checker 判定

只有 `visible === true` 被视为可见；其它值均为违规。全部可见为 `pass/right`，存在隐藏 ArtLayer 为
`fail/error`，并返回名称与节点。LayerSet 自身的可见性不参与本规则。

Collector 不会临时显示或永久修改图层。

```powershell
pnpm cli -- build extend_script --path qa/has_hidden_layer
pnpm cli -- check extend_script --path qa/has_hidden_layer --json
```

<!-- END: auto-generated -->
