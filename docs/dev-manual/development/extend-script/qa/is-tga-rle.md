# C16 is_tga_rle
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/is_tga_rle` / `photoshop.qa.is_tga_rle` |
| Checker | `photoshop.qa.isTgaRLE` |
| Category / Severity / Target | `File` / `Error` / `file` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/is_tga_rle/is_tga_rle.jsx) ·
[Metadata](../../../../../extend_script/src/qa/is_tga_rle/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/is_tga_rle/rule.json)

## Photoshop API 契约

### Photoshop DOM

- `Document.fullName` 对应 COM `Document.FullName`，只读 `File`；未保存文档访问失败。
- `Document.path` / `name` 对应 COM `Document.Path` / `Name`。Collector 使用 Photoshop 返回的目录与文件名
  构造 ExtendScript `File`，但不把绝对路径写入 JSON。
- 扩展名来自 `Document.name` 的最后一个句点。Collector 与 Rule Checker 都逐字使用需求正则
  `^[T|t][G|g][A|a]$`；Collector 只在该正则匹配后读取文件。由于 `|` 位于字符类中，它也被当作可选字符，
  这是为保持原规则语义而保留的行为，不应擅自改写成 `/^tga$/i`。

### ExtendScript File Runtime

- `new File(path)`、`file.encoding = "BINARY"`、`file.open("r")`、`file.seek(2, 0)`、`file.read(1)`、
  `file.close()` 属于 ExtendScript Runtime，不是 Photoshop DOM。
- `BINARY` 把每个 8-bit 字节映射到 0–255 的 Unicode 字符；`seek(2, 0)` 从文件起点定位到偏移 2，
  即 TGA Header 的第三个字节 Image Type。
- `character.charCodeAt(0)` 将该字节规范化为 `typeCode`。打开、定位或读取失败分别进入稳定 `readState`；
  已打开文件始终在 `finally` 关闭。

DOM 基线：*Photoshop JavaScript Object Reference 2020* pp.90–92。二进制编码、`read()` 与 `seek()`：
*JavaScript Tools Guide CC* pp.43、53–55。该 Runtime 行为与 COM 的二进制偏移读取等价，但路径可访问性
仍取决于 Photoshop 进程权限。

## 执行负载

Collector 要求活动文档已经保存，使用 `Document.Path` 与 `Document.Name` 建立 ExtendScript `File`，并以
`BINARY` 编码读取 TGA 文件偏移 2 的单字节图像类型码：

```json
{
    "actual": {
        "extension": "tga",
        "readState": "ok",
        "typeCode": 10
    },
    "evidence": []
}
```

非 TGA 时不打开文件，`readState` 为 `notApplicable`、`typeCode` 为 null。打开失败为 `openError`；偏移字节
不足为 `readError`。文件句柄始终在 `finally` 关闭。

## Checker 判定

- 扩展名不是大小写形式的 TGA：`skip/info`，`skipReason=notApplicable`。
- `openError`：error，代码 `FILE_OPEN`。
- 其它非 `ok` 读取状态：error，代码 `FILE_READ`。
- 类型码 9、10、32、33：`pass/right`，表示 RLE。
- 其它类型码：`fail/error`。

Collector 只读文件头，不保存或重新编码 TGA。相同文件重复执行结果稳定。

```powershell
pnpm cli -- build extend_script --path qa/is_tga_rle
pnpm cli -- check extend_script --path qa/is_tga_rle --json
```

<!-- END: auto-generated -->
