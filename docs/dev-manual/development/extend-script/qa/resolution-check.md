# C03 resolution_check
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/resolution_check` / `photoshop.qa.resolution_check` |
| Checker | `photoshop.qa.resolutionCheck` |
| Category / Severity / Target | `Document` / `Error` / `document` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | `w`、`h`：正整数像素值，各默认 2048 |

源码：[JSX](../../../../../extend_script/src/qa/resolution_check/resolution_check.jsx) ·
[Metadata](../../../../../extend_script/src/qa/resolution_check/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/resolution_check/rule.json)

## Photoshop API 契约

- `app.documents.length` / `app.activeDocument` 对应 COM `Documents.Count` / `ActiveDocument`，负责活动文档前提。
- `psDocument.width` / `height` 对应 COM `Document.Width` / `Height`，两者均为只读 `UnitValue`。
- `UnitValue.as("px")` 属于 ExtendScript Runtime，不是 Photoshop DOM。Collector 先转像素再转有限 `Number`，
  因而 Rule 比较的是像素数，而不是当前尺标单位下的显示字符串。

Collector 不读取或写入 `app.preferences.rulerUnits` / `typeUnits`。API 基线：*Photoshop JavaScript Object
Reference 2020* pp.90–92、160–163；`UnitValue.as()`：*JavaScript Tools Guide CC* p.232。

## 执行负载

Collector 要求活动文档，并把文档宽高的 UnitValue 显式规范化为像素数：

```json
{
    "actual": {
        "height": 2048,
        "width": 2048
    },
    "evidence": [
        {"kind": "fact", "source": "Document.height", "value": 2048, "unit": "px"},
        {"kind": "fact", "source": "Document.width", "value": 2048, "unit": "px"}
    ]
}
```

## 参数与判定

`w` 和 `h` 分别指定宽度和高度，均为最小值 1 的有限整数，各自默认 `2048`。宽度等于 `w` 且高度等于 `h`
时返回 `pass/right`，任一不等时返回 `fail/error`。结果说明包含实际与期望的 `width x height`，单位为 px。
只提供一个维度时，另一个维度使用默认值并继续参与检查；不提供忽略维度或可选比较符的模式。

旧参数 `sizePx` 已移除，传入时返回 `RULE_PARAMETER_UNKNOWN`，不会执行 JSX。零、负数、小数和字符串数字
同样在执行前被拒绝。请求示例（要求 1920×1080）：

```json
{
    "schemaVersion": 1,
    "parameters": {
        "photoshop.qa.resolution_check": {
            "w": 1920,
            "h": 1080
        }
    }
}
```

## 副作用

Collector 不修改单位首选项、活动文档或保存状态，也不创建文档、图层、通道或选择区。未保存的活动文档仍可
检查；没有活动文档时抛出 `NO_ACTIVE_DOCUMENT`，由 Host 转换为 Collector error。

```powershell
pnpm cli -- build extend_script --path qa/resolution_check
pnpm cli -- check extend_script --path qa/resolution_check --request request.json --json
```

<!-- END: auto-generated -->
