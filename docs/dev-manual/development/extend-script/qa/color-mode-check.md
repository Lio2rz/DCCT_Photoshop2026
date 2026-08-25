# C04 color_mode_check
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/color_mode_check` / `photoshop.qa.color_mode_check` |
| Checker | `photoshop.qa.colorModeCheck` |
| Category / Severity / Target | `Color` / `Error` / `document` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |

源码：[JSX](../../../../../extend_script/src/qa/color_mode_check/color_mode_check.jsx) ·
[Metadata](../../../../../extend_script/src/qa/color_mode_check/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/color_mode_check/rule.json)

## Photoshop API 契约

- `psDocument.mode` 对应 COM `Document.Mode`，是只读 `DocumentMode` 枚举。
- `psDocument.bitsPerChannel` 对应 COM `Document.BitsPerChannel`，是 `BitsPerChannelType` 枚举；DOM 将它定义为
  可读写，但本 Collector 只读。
- `DocumentMode.GRAYSCALE/RGB/CMYK/LAB/BITMAP/INDEXEDCOLOR/MULTICHANNEL/DUOTONE` 被显式规范化为
  COM 契约数值 1–8，不依赖 ExtendScript Enumerator 的字符串表现。
- `BitsPerChannelType.ONE/EIGHT/SIXTEEN/THIRTYTWO` 被规范化为 1/8/16/32。

未知枚举会尝试 `Number(value)`，不会猜测新的模式。API 基线为
*Photoshop JavaScript Object Reference 2020* 的 Document（pp.90–92）以及 `BitsPerChannelType`、
`DocumentMode` 常量（pp.200、204）。

## 执行负载

Collector 把 Photoshop 枚举规范化为 COM 兼容数值：DocumentMode 依次为 Grayscale=1、RGB=2、CMYK=3、
Lab=4、Bitmap=5、IndexedColor=6、MultiChannel=7、Duotone=8；BitsPerChannel 输出 1、8、16 或 32。

```json
{
    "actual": {
        "bitsPerChannel": 8,
        "mode": 2
    },
    "evidence": [
        {"kind": "fact", "source": "Document.mode", "value": 2},
        {"kind": "fact", "source": "Document.bitsPerChannel", "unit": "bits", "value": 8}
    ]
}
```

## 参数与判定

两个结构化 select 参数都必须显式提供，并直接传递语义值：

- `mode`：Grayscale=1、RGB=2、CMYK=3、Lab=4、Bitmap=5、IndexedColor=6、MultiChannel=7、Duotone=8。
- `bitsPerChannel`：1、8、16 或 32。

旧参数名和 Option 索引不提供兼容映射。模式和位深均匹配时为 pass；仅模式匹配、仅位深匹配、两者均不匹配
时都为 fail，但输出各自对应的明确文案。Bitmap 1-bit 使用 `mode: 5` 和 `bitsPerChannel: 1`。

```json
{
    "schemaVersion": 1,
    "parameters": {
        "photoshop.qa.color_mode_check": {
            "mode": 5,
            "bitsPerChannel": 1
        }
    }
}
```

Collector 只读；没有活动文档时形成统一执行错误。

## 验证证据

- 离线合约测试覆盖 Bitmap/1-bit 规范化、重复执行稳定性和无活动文档错误。
- 在 Photoshop 26.11.0（`zh_CN`）中创建 16×16、72 ppi 的未保存灰度文档，并通过
  `BitmapConversionOptions` / `ChangeMode.BITMAP` 转为 Bitmap。构建后的 Collector 返回
  `{"bitsPerChannel":1,"mode":5}`。该证据验证 Collector；当前语义参数的 Checker 回归由离线测试覆盖。
- 测试前 Photoshop 无打开文档；清理后临时文档已关闭，文档数从 0 恢复为 0，未产生保存文件。

<!-- END: auto-generated -->
