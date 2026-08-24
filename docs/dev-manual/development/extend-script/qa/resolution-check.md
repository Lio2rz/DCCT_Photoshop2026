# C03 resolution_check
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/resolution_check` / `photoshop.qa.resolution_check` |
| Checker | `photoshop.qa.resolutionCheck` |
| Category / Severity / Target | `Document` / `Error` / `document` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |

源码：[JSX](../../../../../extend_script/src/qa/resolution_check/resolution_check.jsx) ·
[Metadata](../../../../../extend_script/src/qa/resolution_check/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/resolution_check/rule.json)

## Photoshop API 契约

- `app.documents.length` / `app.activeDocument` 对应 COM `Documents.Count` / `ActiveDocument`，负责活动文档前提。
- `app.preferences.rulerUnits` 对应 COM `Preferences.RulerUnits`；`Units.PIXELS` 是 Photoshop 枚举值。
- `app.preferences.typeUnits` 对应 COM `Preferences.TypeUnits`；`TypeUnits.PIXELS` 是 Photoshop 枚举值。
- `psDocument.width` / `height` 对应 COM `Document.Width` / `Height`，两者均为只读 `UnitValue`。
- `UnitValue.as("px")` 属于 ExtendScript Runtime，不是 Photoshop DOM。Collector 先转像素再转有限 `Number`，
  因而 Rule 比较的是像素数，而不是当前尺标单位下的显示字符串。

`rulerUnits` 与 `typeUnits` 是读写首选项，写入等价于更改 Photoshop Preferences；本项按需求不恢复。
API 基线：*Photoshop JavaScript Object Reference 2020* pp.45、90–92、160–163；`UnitValue.as()`：
*JavaScript Tools Guide CC* p.232。

## 执行负载

Collector 要求活动文档，把 `Preferences.RulerUnits` 和 `Preferences.TypeUnits` 设置为像素，再把文档宽高的
UnitValue 规范化为像素数：

```json
{
    "actual": {
        "height": 2048,
        "width": 2048
    },
    "evidence": []
}
```

## 参数与判定

`resolutionCheck_int` 是 number，默认 `2048`。宽度和高度都与该数值严格相等时为 `pass/right`；任一不等时
为 `fail/error`，结果文案包含实际 `width x height`。

```json
{
    "schemaVersion": 1,
    "parameters": {
        "photoshop.qa.resolution_check": {
            "resolutionCheck_int": 4096
        }
    }
}
```

## 副作用

单位设置是规范要求的收敛副作用，不在结束时恢复。第一次执行可能改变偏好设置；后续执行保持像素单位，不创建
文档、图层、通道或选择区。

```powershell
pnpm cli -- build extend_script --path qa/resolution_check
pnpm cli -- check extend_script --path qa/resolution_check --request request.json --json
```

<!-- END: auto-generated -->
