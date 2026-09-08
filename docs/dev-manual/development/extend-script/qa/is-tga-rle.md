# C16 is_tga_rle
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/is_tga_rle` / `photoshop.qa.is_tga_rle` |
| Checker | `photoshop.qa.isTgaRLE` |
| Category / Severity / Target | `File` / `Error` / `file` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无；按文件头图像类型码检查 RLE |

源码：[JSX](../../../../../extend_script/src/qa/is_tga_rle/is_tga_rle.jsx) ·
[Metadata](../../../../../extend_script/src/qa/is_tga_rle/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/is_tga_rle/rule.json)

## Photoshop API 契约

### Photoshop DOM

- `Document.fullName` 对应 COM `Document.FullName`，只读 `File`；未保存文档访问失败。
- `Document.path` / `name` 对应 COM `Document.Path` / `Name`。Collector 使用 Photoshop 返回的目录与文件名
  构造 ExtendScript `File`，但不把绝对路径写入 JSON。
- 扩展名来自 `Document.name` 的最后一个句点。Collector 与 Rule Checker 统一使用 `/^tga$/i`；仅大小写形式
  的 `tga` 被接受，`|GA`、`T|A`、`TG|` 等包含字面量 `|` 的扩展名不会触发文件读取。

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
    "evidence": [
        {
            "details": {"extension": "tga", "readState": "ok"},
            "kind": "fact",
            "source": "TGA.header.imageType",
            "value": 10
        }
    ]
}
```

非 TGA 时不打开文件，`readState` 为 `notApplicable`、`typeCode` 为 null。打开失败为 `openError`；偏移字节
不足为 `readError`。文件句柄始终在 `finally` 关闭。

## Checker 判定

- Checker 使用 `/^tga$/i` 检查 `actual.extension`，与 JSX 一致；其它格式返回 `skip/info`，
  `skipReason=notApplicable`。
- `openError`：error，代码 `FILE_OPEN`。
- 其它非 `ok` 读取状态：error，代码 `FILE_READ`。
- 成功读取后，Checker 检查 `actual.typeCode` 是否属于固定 RLE 类型码集合 `9、10、32、33`；
  匹配时返回 `pass/right`，其它类型码返回 `fail/error`。结果说明包含实际类型码和固定要求。
- `readState` 不属于适用范围过滤条件：文件打开或读取失败必须报告错误，不能被过滤成“不适用”。
- 不提供 yes/no 选项，也不读取布尔型 RLE 事实。旧请求中的 `expected` 已移除，传入时返回
  `RULE_PARAMETER_UNKNOWN`，不会执行 JSX。

Manifest 仅声明身份、兼容性、Checker 和文件目标。按 Rule Manifest 契约，Checker 已提供明确默认行为时，
可以省略 `appliesWhen` 和 `assertion`。本项的 `actual` 是包含三个字段的对象，不能用针对标量的
`assertion: in [9,10,32,33]` 表达字段判断，也不应让 Checker 私自把通用断言重定向到 `typeCode`。

该规则固定检查已保存 TGA 文件是否满足 RLE 类型码要求，无需参数。请求可省略，或仅传入：

```json
{
    "schemaVersion": 1
}
```

Collector 只读文件头，不保存或重新编码 TGA。相同文件重复执行结果稳定。

离线合约测试覆盖混合大小写 `TgA`、RLE type 10、重复执行、文件关闭，以及三个字面量 `|` 位置均不打开文件。

## 验证证据

以下为既有 Photoshop 26.11.0 采集证据。固定检查的文件适用范围、类型码判断和读取失败行为由离线 Checker
和命令测试覆盖，本次未新增 Photoshop 宿主实测声明。

- Photoshop 26.11.0（`zh_CN`）使用 `TargaSaveOptions.rleCompression=true` 生成的真实 TGA 返回
  `extension="tga"`、`readState="ok"`、`typeCode=10`，Rule Host 判定 pass。
- 同一宿主使用 `rleCompression=false` 生成的真实 TGA 返回 type 2，Rule Host 判定 fail。
- 两轮测试均关闭审计文档、删除审计文件，并使 Photoshop 文档数从 0 恢复为 0。
- Windows 文件名不能包含 `|`，因此三个伪扩展名分支属于离线合约验证，不标记为当前宿主实测。

```powershell
pnpm cli build extend_script --path qa/is_tga_rle
pnpm cli check extend_script --path qa/is_tga_rle --json
```

<!-- END: auto-generated -->
