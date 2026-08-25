# C19 naming_with_space
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/naming_with_space` / `photoshop.qa.naming_with_space` |
| Checker | `photoshop.qa.namingWithSpace` |
| Category / Severity / Target | `File` / `Error` / `file` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/naming_with_space/naming_with_space.jsx) ·
[Metadata](../../../../../extend_script/src/qa/naming_with_space/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/naming_with_space/rule.json)

## Photoshop API 契约

- `app.documents.length` / `app.activeDocument` 对应 COM `Documents.Count` / `ActiveDocument`，负责统一的
  活动文档前提。
- `psDocument.name` 对应 COM `Document.Name`，是只读字符串，也是 `fileName/stem/extension` 的唯一来源。
- 文件名拆分与 ASCII 空格 `" "` 搜索属于 ES3 字符串逻辑，不是 Photoshop API；只检查最后一个扩展名
  之前的 `stem`，不会把目录名、全角空格或其他 Unicode 空白算作违规。
- 本项不访问 `Document.fullName`，因此文档名称可读取时不会因为绝对路径没有进入负载而改变判定。

API 基线：*Photoshop JavaScript Object Reference 2020* 的 Application（p.45）与 Document.name
（p.91）。Collector 不调用重命名或保存 API。

## 执行负载

Collector 从活动文档 `Document.Name` 按最后一个点拆分文件名，不访问 `FullName`：

```json
{
    "actual": {
        "extension": "psd",
        "fileName": "hero body.psd",
        "stem": "hero body"
    },
    "evidence": [
        {"kind": "fact", "source": "Document.name.stem", "value": "hero body"}
    ]
}
```

因此该规则要求有活动文档，但不会仅因文档尚未保存而主动触发 FullName 错误。

## Checker 判定

只检查 `stem` 是否包含 ASCII 空格字符 `U+0020`。包含时为 `fail/error`，否则为 `pass/right`；制表符、全角
空格和扩展名中的空格不属于此判定。Collector 只读。

```powershell
pnpm cli -- build extend_script --path qa/naming_with_space
pnpm cli -- check extend_script --path qa/naming_with_space --json
```

<!-- END: auto-generated -->
