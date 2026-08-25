# C07 total_layers
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/total_layers` / `photoshop.qa.total_layers` |
| Checker | `photoshop.qa.totalLayers` |
| Category / Severity / Target | `Layer` / `Info` / `layers` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/total_layers/total_layers.jsx) ·
[Metadata](../../../../../extend_script/src/qa/total_layers/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/total_layers/rule.json)

## Photoshop API 契约

- `psDocument.layers` 对应 COM `Document.Layers`，是顶层混合 `Layers` 集合，成员可为 `ArtLayer` 或
  `LayerSet`。
- `psDocument.layers.length` 对应 COM `Layers.Count`，只统计文档根容器中的直接子对象。
- 本项刻意不使用 `Document.artLayers`、`Document.layerSets` 或递归 T1，因此嵌套组内对象不计入
  `topLevelCount`。

集合读取为只读且保持 Photoshop 返回顺序。API 基线：*Photoshop JavaScript Object Reference 2020*
的 `Document.layers`（p.91）以及 `LayerSet.layers`（p.131，用于区分嵌套容器语义）。

## 执行负载

Collector 只读取 `Document.Layers.Count`。该集合同时包含顶层 ArtLayer 和 LayerSet，但不会递归统计组内对象：

```json
{
    "actual": {
        "topLevelCount": 12
    },
    "evidence": [
        {"kind": "fact", "source": "Document.layers.length", "value": 12}
    ]
}
```

## Checker 判定

这是信息项，始终返回 `pass/info`，并在文案中显示 `topLevelCount`。它不设置最大或最小图层数，也不输出
节点。Collector 只读且需要活动文档。

```powershell
pnpm cli -- build extend_script --path qa/total_layers
pnpm cli -- check extend_script --path qa/total_layers --json
```

<!-- END: auto-generated -->
