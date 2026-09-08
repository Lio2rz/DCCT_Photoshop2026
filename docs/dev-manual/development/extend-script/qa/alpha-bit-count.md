# C05 alpha_bit_count
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/alpha_bit_count` / `photoshop.qa.alpha_bit_count` |
| Checker | `photoshop.qa.alphaBitCount` |
| Category / Severity / Target | `Channel` / `Info` / `channels` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | `bitsPerChannel`：1/8/16/32，默认 8 |

源码：[JSX](../../../../../extend_script/src/qa/alpha_bit_count/alpha_bit_count.jsx) ·
[Metadata](../../../../../extend_script/src/qa/alpha_bit_count/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/alpha_bit_count/rule.json)

## Photoshop API 契约

- `psDocument.bitsPerChannel` 对应 COM `Document.BitsPerChannel`；Collector 将枚举转换为 1/8/16/32。
- `psDocument.channels` 对应 COM `Document.Channels`，是只读 `Channels` 集合。
- `psDocument.channels.length` 对应 COM `Channels.Count`，统计集合中的全部颜色、Alpha 和 Spot 通道；
  bits/pixel 仍以全部通道数计算。
- Collector 读取每个 `Channel.kind`：`COMPONENT` 是文档颜色模式的组件通道，`MASKEDAREA` 和
  `SELECTEDAREA` 是 Alpha 通道，`SPOTCOLOR` 是专色通道；未知枚举单独计数。
- Collector 同时返回数值 `Document.mode`，避免 RGB、CMYK、Lab、灰度和多通道文档产生相同且不可恢复的
  `actual`。它只读通道集合，不改变活动通道、通道顺序或文档模式。

分类计数与 `bitsPerPixel` 是 Collector/Host 依据这些原始值推导的结果，不是 Photoshop DOM 属性。API 基线：
*Photoshop JavaScript Object Reference 2020* 的 Channel/Channels（pp.74–76）、Document（p.90）和
`BitsPerChannelType`/`ChannelType`（pp.200–201）。

## 执行负载

Collector 读取文档模式、位深以及每个通道的类型，保留原有字段并增加可恢复的分类信息：

```json
{
    "actual": {
        "alphaChannelCount": 0,
        "bitsPerChannel": 8,
        "channelCount": 4,
        "channelKinds": ["component", "component", "component", "component"],
        "componentChannelCount": 4,
        "mode": 3,
        "spotChannelCount": 0,
        "unknownChannelCount": 0
    },
    "evidence": [
        {"kind": "fact", "source": "Document.bitsPerChannel", "unit": "bits", "value": 8},
        {
            "details": {
                "alphaChannelCount": 0,
                "componentChannelCount": 4,
                "mode": 3,
                "spotChannelCount": 0,
                "unknownChannelCount": 0
            },
            "kind": "fact",
            "source": "Document.channels",
            "value": 4
        }
    ]
}
```

## Checker 判定

Checker 将 `actual.bitsPerChannel` 与所选 `bitsPerChannel` 严格比较：一致时返回 `pass/right`，
否则返回 `fail/error`。参数为数值选项 1、8、16、32，默认 8，不接受字符串数字。规则保留 `Info` severity，
但位深不符仍是失败结果。通道数量和文档颜色模式不参与位深匹配；无 Alpha 通道时也按文档每通道位深判定。

Checker 同时保留以下统计：

```text
bitsPerPixel = bitsPerChannel * channelCount
alphaCount = count(kind == maskedArea or kind == selectedArea)
```

Rule Host 根据结构化分类报告 Alpha 数量；Spot 和未知通道存在时单独列出。CMYK 的
四个 `component` 通道因此不会再被误报为一个 Alpha 通道。bits/pixel 继续保持参考实现的定义，即每通道
位深乘以集合中的全部通道数。结果说明同时包含实际和期望的 bits/channel；bits/pixel 仅用于统计展示。

请求示例（要求每通道 16 位）：

```json
{
    "schemaVersion": 1,
    "parameters": {
        "photoshop.qa.alpha_bit_count": { "bitsPerChannel": 16 }
    }
}
```

将示例保存为 `request.json`，通过 `--request request.json` 传入；省略请求时默认要求每通道 8 位。

Collector 只读且需要活动文档。

```powershell
pnpm cli -- build extend_script --path qa/alpha_bit_count
pnpm cli -- check extend_script --path qa/alpha_bit_count --json
```

<!-- END: auto-generated -->
