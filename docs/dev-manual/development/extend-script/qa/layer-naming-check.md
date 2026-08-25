# C08 layer_naming_check
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/layer_naming_check` / `photoshop.qa.layer_naming_check` |
| Checker | `photoshop.qa.layerNamingCheck` |
| Category / Severity / Target | `Naming` / `Error` / `layers` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/layer_naming_check/layer_naming_check.jsx) ·
[Metadata](../../../../../extend_script/src/qa/layer_naming_check/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/layer_naming_check/rule.json)

## Photoshop API 契约

- `Document.artLayers` / `LayerSet.artLayers` 对应各容器的 COM `ArtLayers` 集合。
- `Document.layerSets` / `LayerSet.layerSets` 对应各容器的 COM `LayerSets` 集合。
- 两类集合的 `length` 对应 COM `Count`，`collection[index]` 对应 0-based `Item(index)` 访问。
- `ArtLayer.name` 与 `LayerSet.name` 对应 COM `Name`，均为读写字符串；Collector 只读。
- T1 在每个容器中先枚举全部 `ArtLayer`，再枚举全部 `LayerSet`，最后按同一 `LayerSet` 顺序递归。
  `node.containerPath` 保存父组的 0-based `LayerSet` 索引，不以可能重复的名称标识对象。

ASCII 命名正则只存在于 Node Checker，不是 Photoshop API。API 基线为
*Photoshop JavaScript Object Reference 2020* 的 ArtLayer（pp.55–56）、Document（pp.90–92）与
LayerSet（p.131）。

## 执行负载

Collector 使用 T1 遍历全部 ArtLayer 和 LayerSet，保留每个名称及稳定节点。`actual` 本身是数组：

```json
{
    "actual": [
        {
            "name": "body_diffuse",
            "node": {
                "containerPath": [],
                "index": 0,
                "name": "body_diffuse",
                "objectType": "artLayer"
            }
        }
    ],
    "evidence": [
        {"kind": "fact", "source": "Document.layerTree.names", "value": 1}
    ]
}
```

## Checker 判定

每个名称必须匹配精确正则 `^[A-Za-z0-9_/ ]+$`，即 ASCII 英文字母、数字、下划线、斜线和 U+0020。
制表符、换行、NBSP、全角空格及所有非 ASCII 字符都不允许。全部匹配为 `pass/right`；任一不匹配为
`fail/error`，并返回违规名称与对应 `node` 列表。

Collector 只读。节点顺序由容器索引而不是名称决定，因此重复名称不会破坏定位。

```powershell
pnpm cli -- build extend_script --path qa/layer_naming_check
pnpm cli -- check extend_script --path qa/layer_naming_check --json
```

<!-- END: auto-generated -->
