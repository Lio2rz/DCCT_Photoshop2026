# C01 ext_is_lowercase
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/ext_is_lowercase` / `photoshop.qa.ext_is_lowercase` |
| Checker | `photoshop.qa.extIsLowercase` |
| Category / Severity / Target | `File` / `Warning` / `file` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/ext_is_lowercase/ext_is_lowercase.jsx) ·
[Metadata](../../../../../extend_script/src/qa/ext_is_lowercase/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/ext_is_lowercase/rule.json)

## Photoshop API 契约

- `app.documents.length` 对应 COM `Application.Documents.Count`，用于区分“没有打开文档”；它不进入负载。
- `app.activeDocument` 对应 COM `Application.ActiveDocument`，返回当前前景 `Document`。
- `psDocument.fullName` 对应 COM `Document.FullName`，是只读 `File`。Collector 读取它只为确认文档已保存；
  未保存文档访问该属性会失败，宿主据此形成统一 Collector 执行错误。绝对路径不会写入 JSON。
- `psDocument.name` 对应 COM `Document.Name`，是只读字符串，也是 `fileName/stem/extension` 的唯一数据源。
- 扩展名拆分和小写比较是 ES3 字符串逻辑，不是 Photoshop API；最后一个句点后的文本才是扩展名。

上述属性见 *Adobe Photoshop JavaScript Object Reference 2020* 的 Application（p.45）与 Document
（pp.90–92）。Metadata 的 Photoshop 13.0 下限只表示允许执行，不是这些属性已在所有目标版本对拍的证据。

## 执行负载

Collector 要求存在活动文档，并访问 `Document.FullName` 以确认文档已经保存。随后从 `Document.Name` 按最后一个
点拆分文件名：

```json
{
    "actual": {
        "extension": "psd",
        "fileName": "asset.psd",
        "stem": "asset"
    },
    "evidence": [
        {"kind": "fact", "source": "Document.name.extension", "value": "psd"}
    ]
}
```

未保存文档或没有活动文档时，异常交给宿主并形成 `COLLECTOR_EXECUTION`。

## Checker 判定

Checker 比较 `extension` 与其 `en-US` 小写形式。完全相同为 `pass/right`，包含大写字符为 `fail/warn`。
Collector 和 Checker 都不修改 Photoshop 状态；相同文档重复执行产生相同 JSON。

```powershell
pnpm cli -- build extend_script --path qa/ext_is_lowercase
pnpm cli -- check extend_script --path qa/ext_is_lowercase --json
```

<!-- END: auto-generated -->
