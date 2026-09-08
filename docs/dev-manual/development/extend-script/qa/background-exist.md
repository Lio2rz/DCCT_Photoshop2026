# C06 background_exist
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/background_exist` / `photoshop.qa.background_exist` |
| Checker | `photoshop.qa.backgroundExist` |
| Category / Severity / Target | `Layer` / `Error` / `layers` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | `expected`：`yes/no`，默认 `yes` |

源码：[JSX](../../../../../extend_script/src/qa/background_exist/background_exist.jsx) ·
[Metadata](../../../../../extend_script/src/qa/background_exist/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/background_exist/rule.json)

## Photoshop API 契约

- `psDocument.backgroundLayer` 对应 COM `Document.BackgroundLayer`，是只读 `ArtLayer` 引用。
- `backgroundLayer.name` 对应 COM `ArtLayer.Name`，是读写字符串；Collector 仅将名称作为证据和节点字段，
  不用本地化显示名判断背景身份。
- `psDocument.artLayers` 对应 COM `Document.ArtLayers`；节点索引明确使用 `artLayers.length - 1`，符合背景层
  位于 ArtLayers 集合末项的当前契约。它不用名称反查对象，因此重复名称不会改变节点身份。
- 没有背景层时，读取 `backgroundLayer` 会抛出 Photoshop DOM 异常。`try/catch` 仅覆盖这一预期访问；
  名称或节点构造发生的非预期异常不会被误报为“背景层不存在”。Collector 不创建或转换背景层。

API 基线：*Photoshop JavaScript Object Reference 2020* 的 ArtLayer（pp.55–56）与 Document（p.90）。
`isBackgroundLayer` 无需重复用于判定，因为成功取得 `Document.BackgroundLayer` 已经提供结构身份。

## 执行负载

Collector 尝试读取 `Document.BackgroundLayer`。存在时返回名称和稳定节点；属性不可用时返回不存在：

```json
{
    "actual": {
        "exists": true,
        "name": "Background",
        "node": {
            "containerPath": [],
            "index": 0,
            "name": "Background",
            "objectType": "artLayer"
        }
    },
    "evidence": [
        {
            "details": {"name": "Background"},
            "kind": "fact",
            "source": "Document.backgroundLayer",
            "value": true
        }
    ]
}
```

背景节点位于根容器，索引按 `Document.ArtLayers.Count - 1` 计算。不存在时 `name` 和 `node` 均为 null。

## Checker 判定

- `expected="yes"` 要求背景层存在，`expected="no"` 要求不存在。
- 实际存在状态与选择一致时返回 `pass/right`，否则返回 `fail/error`。结果说明包含实际状态和期望值；
  背景层名称仅进入结果说明，不参与判定。参数只接受小写字符串 `yes/no`，不接受布尔值。

请求示例（要求没有背景层）：

```json
{
    "schemaVersion": 1,
    "parameters": {
        "photoshop.qa.background_exist": { "expected": "no" }
    }
}
```

将示例保存为 `request.json`，通过 `--request request.json` 传入；省略请求时默认要求背景层存在。

因此 `Background`、`背景` 等 Photoshop 本地化名称不会造成存在性误报；英文命名政策如有需要，
应由独立且显式支持 locale 的命名规则负责。Photoshop 26.11.0 实测中，重命名真实背景层会将其转换为
`isBackgroundLayer === false` 的普通图层，C06 会按结构正确报告背景层不存在。

Collector 只读，不会为了满足规则而创建或重命名背景层。

```powershell
pnpm cli -- build extend_script --path qa/background_exist
pnpm cli -- check extend_script --path qa/background_exist --json
```

<!-- END: auto-generated -->
