# C15 color_threshold_value
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/color_threshold_value` / `photoshop.qa.color_threshold_value` |
| Checker | `photoshop.qa.colorThresholdValue` |
| Category / Severity / Target | `Color` / `Error` / `document` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 宿主实测 | Photoshop `26.11.0`（Windows） |

源码：[JSX](../../../../../extend_script/src/qa/color_threshold_value/color_threshold_value.jsx) ·
[Metadata](../../../../../extend_script/src/qa/color_threshold_value/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/color_threshold_value/rule.json)

## 参数

| 参数 | 类型 | 值 |
| --- | --- | --- |
| `channel` | 必填 select | 0=RGB、1=R、2=G、3=B、4=Saturation、5=Brightness |
| `minimum` | integer | 0～255，默认 40 |
| `maximum` | integer | 0～255，默认 239 |

RGB 选项读取 R/G/B 三组组件通道直方图；R、G、B 只读取对应单组。Saturation/Brightness 在合并的隔离
副本中把 RGB 编码转换为 HSB，再分别读取 G/B 组件通道。`minimum <= maximum` 是 Manifest 的跨参数关系，
Host 在执行 JSX 前校验边界与关系。

```json
{
    "schemaVersion": 1,
    "parameters": {
        "photoshop.qa.color_threshold_value": {
            "channel": 0,
            "minimum": 40,
            "maximum": 239
        }
    }
}
```

## Photoshop API 契约

### DOM 与 COM 对照

- `Document.mode`、`activeLayer`、`selection`、`componentChannels` 对应 COM 的 `Mode`、`ActiveLayer`、
  `Selection`、组件通道集合。只有 RGB（规范化数值 2）进入直方图路径。
- Collector 先通过 `Document.duplicate()` 创建隔离副本，只在副本上取消选择、切换活动图层和活动通道；
  Saturation/Brightness 使用 `Document.duplicate(undefined, true)` 得到合并副本。
- RGB 路径读取 `Document.componentChannels[index].histogram`。结果复制为固定 256 个数字，集合按 0-based
  索引访问。
- T2 会在副本中设置 `Document.activeLayer`，读取第一个成功的直方图；`finally` 使用
  `Document.close(SaveOptions.DONOTSAVECHANGES)` 关闭副本并恢复源活动文档。

参考手册指出 `Channel.histogram` 对 component channel 并非所有 Host 都有效；本 Collector 仍按原 COM
流程尝试读取，并把不可读取状态确定地转为 `noReadableLayer`。这也是 C15 必须实机对拍的原因。

### HSB Action Manager 契约

Saturation/Brightness 使用 `executeAction(charIDToTypeID("HsbP"), descriptor, DialogModes.NO)`。描述符显式声明
`Inpt/ClrS/RGBC` 和 `Otpt/ClrS/HSBl`，与参考实现的 RGB→HSB 转换一致；转换后的 H、S、B 分别编码到 R、G、B
组件通道，因此 channel 4 读取索引 1，channel 5 读取索引 2。该路径不复制或粘贴像素，不使用剪贴板。

`HsbP` 是 JavaScript Reference 附录中的 `HSBHSL` 四字符事件，不是 UXP `batchPlay` 字符串。该事件仍需完成
Photoshop v23～v27 严格宿主矩阵。

API 基线：*Photoshop JavaScript Object Reference 2020* pp.55–56、74–76、90–95、168–170、213。

## Collector 负载

```json
{
    "actual": {
        "channel": 0,
        "histograms": [[0, 12, 0]],
        "mode": 2,
        "readState": "ok"
    },
    "evidence": [{
        "kind": "fact",
        "source": "Document.componentChannels.histogram",
        "value": "ok",
        "details": {"channel": 0, "histogramCount": 3}
    }]
}
```

真实直方图每组固定 256 bins。`mode` 使用 COM 兼容枚举数值，RGB 为 2。`readState` 可能是 `ok`、
`notRgb`、`parameterMissing`、`noReadableLayer` 或 `hsbUnavailable`。通过 CLI Check 时必填参数会在执行前
校验，因此 `parameterMissing` 主要用于描述直接运行 Collector 的防御路径。

## Checker 判定

每个直方图都按以下区间检查：

```text
低端违规 bins = [0, min - 1]
高端违规 bins = [max + 1, 255]
```

区间会限制到 0–256；低端判断明确包含 bin 0。任一违规区间的计数大于 0 即为 `fail/error`，否则为
`pass/right`。非 RGB 文档返回 `DOCUMENT_NOT_RGB`；找不到可读图层返回 `HISTOGRAM_UNAVAILABLE`；直接运行
Collector 传入非法通道时返回 `COLLECTOR_PARAMETER_INVALID`。Host 参数错误会在执行前返回
`RULE_PARAMETER_RANGE` 或 `RULE_PARAMETER_RELATION`，且不调用 Photoshop executor。HSBHSL Action 不可用时返回
`HSB_UNAVAILABLE`。

## 状态与清理

Collector 只在隔离副本文档中取消选择、切换活动图层与活动通道；HSB 路径也只转换合并副本。所有清理位于
`finally`：关闭副本且恢复源活动文档。它不使用剪贴板，也不修改原文档图层、通道、选择区、历史、保存状态
或首选项。

离线异常注入证明清理控制流；仍需在 Windows Photoshop v23～v27 的真实 Host 上验证成功与强制异常快照。

Photoshop `26.11.0` 已实测 RGB→HSB 成功路径和 Rule Host 链路：16×16 纯红临时文档的 Saturation 与
Brightness 均只占用 bin 255（256 pixels），重复采集稳定；阈值 `[0, 254]` 均返回 `fail`。执行前后临时源
文档保持 1 个图层、3 个通道、相同活动图层、无选择区、相同历史数与未保存状态，关闭后文档数恢复。其他严格
版本以及真实 Host 强制异常路径仍未验证。

```powershell
pnpm cli build extend_script --path qa/color_threshold_value
pnpm cli check extend_script --path qa/color_threshold_value --request request.json --json
```

<!-- END: auto-generated -->
