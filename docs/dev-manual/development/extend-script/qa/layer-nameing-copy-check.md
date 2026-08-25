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

名称归一化和判重是 Node Checker 的纯字符串逻辑，不会调用 Photoshop 的重命名、查找或删除 API。
`ArtLayer.duplicate()` / `LayerSet.duplicate()` 的复制能力由 *Photoshop JavaScript Object Reference 2020*
pp.55–56、62、90–92、131 支持；自动生成的本地化名称不属于该参考手册承诺的契约。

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
    "evidence": [
        {"kind": "fact", "source": "Document.layerTree.containers", "value": 1}
    ]
}
```

实际节点包含完整的 `containerPath/objectType/index/name`。

## Checker 判定

对同一数组按出现顺序处理名称，只移除完整的尾部副本词元 `" copy"`、`" 副本"` 或 `" 拷贝"`，
以及这些词元后的正整数编号（如 `" copy 2"`、`" 拷贝 2"`）。连续的本地化副本词元会重复移除，
以覆盖复制一个已经带副本后缀的图层。匹配区分大小写，并要求词元前存在 U+0020 空格。

规范化名称已注册，或原名称与已注册规范化名称相同，均判定为重复。`body/bod`、`copy/空名称` 和
`abc/abc copyy` 不会被合并；ArtLayer 与 LayerSet、不同容器之间仍独立判重。无重复为 `pass/right`；
发现重复或副本关系为 `fail/warn`，附带后出现的违规名称和节点。Collector 保留原始名称且只读。

Photoshop 26.11.0 `zh_CN` 宿主实测：连续复制 ArtLayer 和 LayerSet 都生成 `"name 拷贝"`、
`"name 拷贝 2"`；复制名为 `"name copy"` 的对象生成 `"name copy 拷贝"`。英文 `copy` 与参考代码的
`副本` 形式保留为兼容规则；其他 Photoshop 语言界面的自动命名尚未实测，不宣称支持。

```powershell
pnpm cli -- build extend_script --path qa/layer_nameing_copy_check
pnpm cli -- check extend_script --path qa/layer_nameing_copy_check --json
```

<!-- END: auto-generated -->
