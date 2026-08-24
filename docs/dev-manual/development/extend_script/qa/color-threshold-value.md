# C15 color_threshold_value
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/color_threshold_value` / `photoshop.qa.color_threshold_value` |
| Checker | `photoshop.qa.colorThresholdValue` |
| Category / Severity / Target | `Color` / `Error` / `document` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |

源码：[JSX](../../../../../extend_script/src/qa/color_threshold_value/color_threshold_value.jsx) ·
[Metadata](../../../../../extend_script/src/qa/color_threshold_value/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/color_threshold_value/rule.json)

## 参数

| 参数 | 类型 | 值 |
| --- | --- | --- |
| `channel` | 必填 select | 0=RGB、1=R、2=G、3=B、4=Saturation、5=Brightness |
| `colorThresholdValue_min` | integer | 默认 40 |
| `colorThresholdValue_max` | integer | 默认 239 |

RGB 选项读取 R/G/B 三组通道直方图；R、G、B 只读取对应单组。Saturation 和 Brightness 会通过固定
`HsbP` Action Manager 事件生成 HSB 表示，再读取对应通道。

```json
{
    "schemaVersion": 1,
    "parameters": {
        "photoshop.qa.color_threshold_value": {
            "channel": 0,
            "colorThresholdValue_min": 40,
            "colorThresholdValue_max": 239
        }
    }
}
```

## Photoshop API 契约

### DOM 与 COM 对照

- `Document.mode`、`activeLayer`、`selection`、`channels` 对应 COM 的 `Mode`、`ActiveLayer`、
  `Selection`、`Channels`。只有 RGB（规范化数值 2）进入直方图路径。
- `Selection.bounds` 用于探测现有选择区；`Channels.add()`、`Selection.store(channel)`、
  `Selection.load(channel)`、`Selection.deselect()` 与 `Channel.remove()` 保存并恢复选择区。
- RGB 路径读取 `Document.channels[index].histogram`。结果复制为固定 256 个数字，集合按 0-based 索引访问。
- T2 会设置 `Document.activeLayer`，并临时切换候选 `ArtLayer.visible`，读取第一个成功的直方图后在
  `finally` 恢复原可见性和活动图层。
- HSB 路径使用 `Document.duplicate()`、`mergeVisibleLayers()`、`ArtLayer.copy()`、`Document.paste()`、
  `ArtLayer.remove()` 与 `Document.close(SaveOptions.DONOTSAVECHANGES)` 管理临时内容。

参考手册指出 `Channel.histogram` 对 component channel 并非所有 Host 都有效；本 Collector 仍按原 COM
流程尝试读取，并把不可读取状态确定地转为 `noReadableLayer`。这也是 C15 必须实机对拍的原因。

### Action Manager 与外部状态

`executeAction(charIDToTypeID("HsbP"), undefined, DialogModes.NO)` 没有等价的高层 DOM 方法。
`HsbP` 是 JavaScript Reference 附录中的 `HSBHSL` 四字符事件，不是 UXP `batchPlay` 字符串。副本文档的
合成图层先复制到 Photoshop 剪贴板再粘贴回原文档；临时文档和图层会清理，但剪贴板内容不会恢复。

API 基线：*Photoshop JavaScript Object Reference 2020* pp.55–56、74–76、90–95、168–170、213、
`HSBHSL/HsbP` pp.218–225。Action Manager 的事件与描述符仍需按目标 Host 或 ScriptListener 记录验证。

## Collector 负载

```json
{
    "actual": {
        "channel": 0,
        "histograms": [[0, 12, 0]],
        "mode": 2,
        "readState": "ok"
    },
    "evidence": []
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
`pass/right`。非 RGB 文档返回 `DOCUMENT_NOT_RGB`；找不到可读图层返回 `HISTOGRAM_UNAVAILABLE`；HSB
Action 不可用返回 `HSB_UNAVAILABLE`。

## 状态与清理

执行前保存活动图层和选择区；有选择区时存入临时通道。读取期间取消选择，结束时恢复选择区、活动图层和活动
文档，并删除临时通道。HSB 路径会复制文档、合并可见图层、复制内容到原文档的临时层、执行 `HsbP`，随后
关闭副本并删除临时层。所有清理位于 `finally`。

最终可见文档状态和序列化结果应幂等，但 Photoshop 历史记录可能增加。该 Action Manager 路径仍需在目标
Photoshop 13/21/22 等 Host 上实测，离线测试不能证明兼容。

```powershell
pnpm cli -- build extend_script --path qa/color_threshold_value
pnpm cli -- check extend_script --path qa/color_threshold_value --request request.json --json
```

<!-- END: auto-generated -->
