# C06 background_exist
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/background_exist` / `photoshop.qa.background_exist` |
| Checker | `photoshop.qa.backgroundExist` |
| Category / Severity / Target | `Layer` / `Error` / `layers` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/background_exist/background_exist.jsx) ·
[Metadata](../../../../../extend_script/src/qa/background_exist/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/background_exist/rule.json)

## Photoshop API 契约

- `psDocument.backgroundLayer` 对应 COM `Document.BackgroundLayer`，是只读 `ArtLayer` 引用。
- `backgroundLayer.name` 对应 COM `ArtLayer.Name`，是读写字符串；Collector 只读并与对象引用一起形成节点。
- `psDocument.artLayers` 对应 COM `Document.ArtLayers`；节点索引明确使用 `artLayers.length - 1`，符合背景层
  位于 ArtLayers 集合末项的当前契约。它不用名称反查对象，因此重复名称不会改变节点身份。
- 没有背景层时，读取 `backgroundLayer` 会抛出 Photoshop DOM 异常。当前 `try/catch` 同时覆盖名称和
  `artLayers.length` 读取，因此这些访问中的任何异常都会规范化为 `exists: false`；Collector 不创建或转换
  背景层。

API 基线：*Photoshop JavaScript Object Reference 2020* 的 ArtLayer（pp.55–56）与 Document（p.90）。
`isBackgroundLayer` 并未用于判定，因为需求对应的 COM 调用是 `Document.BackgroundLayer`。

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
    "evidence": []
}
```

背景节点位于根容器，索引按 `Document.ArtLayers.Count - 1` 计算。不存在时 `name` 和 `node` 均为 null。

## Checker 判定

- `exists !== true`：`fail/error`，背景层不存在。
- 名称按 `en-US` 小写后等于 `background`：`pass/right`。
- 层存在但名称不正确：`fail/warn`，最终结果附带节点。

Collector 只读，不会为了满足规则而创建或重命名背景层。

```powershell
pnpm cli -- build extend_script --path qa/background_exist
pnpm cli -- check extend_script --path qa/background_exist --json
```

<!-- END: auto-generated -->
