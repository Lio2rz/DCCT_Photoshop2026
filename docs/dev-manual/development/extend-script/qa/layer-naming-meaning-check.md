# C09 layer_naming_meaning_check
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/layer_naming_meaning_check` / `photoshop.qa.layer_naming_meaning_check` |
| Checker | `photoshop.qa.layerNamingMeaningCheck` |
| Category / Severity / Target | `Naming` / `Warning` / `layers` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/layer_naming_meaning_check/layer_naming_meaning_check.jsx) ·
[Metadata](../../../../../extend_script/src/qa/layer_naming_meaning_check/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/layer_naming_meaning_check/rule.json)

## Photoshop API 契约

- 图层采集使用 `Document/LayerSet.artLayers`、`Document/LayerSet.layerSets`、集合 `length` 与 0-based
  `collection[index]`，对应 COM 的两类子集合、`Count` 和 `Item(index)`。
- 名称读取使用 `ArtLayer.name` / `LayerSet.name`，对应 COM `ArtLayer.Name` / `LayerSet.Name`。
- 节点仍按 T1 的“ArtLayer → LayerSet → 递归”顺序建立，确保即使 Dictionary 不可用，Collector 负载也与
  C08、C10 使用相同对象身份。
- “名称含义”需要的 Dictionary 不是 Photoshop DOM、ExtendScript Runtime 或 Action Manager API；当前仓库
  没有可调用词典，因此宿主固定返回 `DICTIONARY_UNAVAILABLE`。

API 基线：*Photoshop JavaScript Object Reference 2020* pp.55–56、90–92、131。此项的固定 error 是
Rule Host 能力状态，不表示 Photoshop API 调用失败。

## 执行负载

Collector 与 C08 相同，使用 T1 返回全部 ArtLayer 和 LayerSet 的 `{name,node}` 数组。采集过程仍然需要活动
文档，因此无活动文档时优先形成统一 Collector 执行错误。

```json
{
    "actual": [
        {
            "name": "body",
            "node": {
                "containerPath": [],
                "index": 0,
                "name": "body",
                "objectType": "artLayer"
            }
        }
    ],
    "evidence": []
}
```

## Checker 状态

词典 Checker 尚未实现。只要 Collector 正常完成，宿主都会稳定返回：

- `status: error`
- `error.code: DICTIONARY_UNAVAILABLE`
- `error.message: CEDICT checker is intentionally pending.`

该行为是明确占位，不应被解释为图层名称违规或通过。Collector 只读、无临时对象，重复执行结果确定。

```powershell
pnpm cli -- build extend_script --path qa/layer_naming_meaning_check
pnpm cli -- check extend_script --path qa/layer_naming_meaning_check --json
```

<!-- END: auto-generated -->
