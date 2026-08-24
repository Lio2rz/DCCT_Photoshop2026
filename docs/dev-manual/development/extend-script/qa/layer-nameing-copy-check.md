# C10 layer_nameing_copy_check
<!-- BEGIN: auto-generated -->

Package 名中的 `nameing` 是既有兼容标识，文档和 Capability ID 均保留该拼写。

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/layer_nameing_copy_check` / `photoshop.qa.layer_nameing_copy_check` |
| Checker | `photoshop.qa.layerNameingCopyCheck` |
| Category / Severity / Target | `Naming` / `Warning` / `layers` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/layer_nameing_copy_check/layer_nameing_copy_check.jsx) ·
[Metadata](../../../../../extend_script/src/qa/layer_nameing_copy_check/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/layer_nameing_copy_check/rule.json)

## Photoshop API 契约

- 每个 `Document` 或 `LayerSet` 容器分别读取 `artLayers` 与 `layerSets`，对应 COM 的两类子集合。
- 两类集合都按 `length` 和 0-based `[index]` 顺序读取；不会用混合 `layers` 集合重建顺序。
- `ArtLayer.name` / `LayerSet.name` 对应 COM `Name`。Collector 将两类名称分别放入
  `artLayers` / `layerSets` 数组，保留对象类型边界。
- `containerPath` 只由父 `LayerSet` 的同类索引组成；同名组不会合并。递归顺序遵循 T1。

移除 `" copy"` / `" 副本"` 字符集并判重是 Node Checker 的纯字符串逻辑，不会调用 Photoshop 的
重命名、查找或删除 API。API 基线：*Photoshop JavaScript Object Reference 2020* pp.55–56、90–92、131。

## 执行负载

Collector 为根文档和每个 LayerSet 分别建立容器记录。每个容器内的 ArtLayer 与 LayerSet 使用独立数组，
不会跨对象类型或跨容器判重：

```json
{
    "actual": {
        "containers": [
            {
                "artLayers": [{ "name": "body copy", "node": {} }],
                "containerPath": [],
                "layerSets": [{ "name": "body", "node": {} }]
            }
        ]
    },
    "evidence": []
}
```

实际节点包含完整的 `containerPath/objectType/index/name`。

## Checker 判定

对同一数组按出现顺序处理名称。规范化不是删除固定后缀，而是连续移除右端属于下列字符集的字符：

1. `{空格, c, o, p, y}`，对应字符串 `" copy"` 的字符集合。
2. `{空格, 副, 本}`，对应字符串 `" 副本"` 的字符集合。

规范化名称已注册，或原名称与已注册规范化名称相同，均判定为重复。无重复为 `pass/right`；发现重复或
copy 语义为 `fail/warn`，附带违规名称和节点。Collector 只读。

```powershell
pnpm cli -- build extend_script --path qa/layer_nameing_copy_check
pnpm cli -- check extend_script --path qa/layer_nameing_copy_check --json
```

<!-- END: auto-generated -->
