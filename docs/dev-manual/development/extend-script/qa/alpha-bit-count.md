# C05 alpha_bit_count
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/alpha_bit_count` / `photoshop.qa.alpha_bit_count` |
| Checker | `photoshop.qa.alphaBitCount` |
| Category / Severity / Target | `Channel` / `Info` / `channels` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/alpha_bit_count/alpha_bit_count.jsx) ·
[Metadata](../../../../../extend_script/src/qa/alpha_bit_count/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/alpha_bit_count/rule.json)

## Photoshop API 契约

- `psDocument.bitsPerChannel` 对应 COM `Document.BitsPerChannel`；Collector 将枚举转换为 1/8/16/32。
- `psDocument.channels` 对应 COM `Document.Channels`，是只读 `Channels` 集合。
- `psDocument.channels.length` 对应 COM `Channels.Count`，统计集合中的全部颜色、Alpha 和 Spot 通道；
  Collector 不按 `Channel.kind` 过滤，也不改变活动通道。
- ExtendScript 集合以 0-based 索引访问，但本项只读取 `length`，不会访问或重排任何 `Channel` 对象。

`alphaCount` 与 `bitsPerPixel` 是宿主依据这些原始值推导的结果，不是 Photoshop DOM 属性。API 基线：
*Photoshop JavaScript Object Reference 2020* 的 Channel/Channels（pp.74–76）、Document（p.90）和
`BitsPerChannelType`（p.200）。

## 执行负载

Collector 读取 `Document.BitsPerChannel` 和 `Document.Channels.Count`，并把位深枚举转成数值：

```json
{
    "actual": {
        "bitsPerChannel": 8,
        "channelCount": 4
    },
    "evidence": []
}
```

## Checker 判定

该 Rule 是信息项，始终返回 `pass/info`。Checker 计算：

```text
bitsPerPixel = bitsPerChannel * channelCount
alphaCount = channelCount >= 4 ? channelCount - 3 : 0
```

通道数少于 4 时文案显示没有 Alpha 通道；否则显示 Alpha 数量和 bits/pixel。此算法忠实保留原检查的 RGB
三基础通道假设，不根据 DocumentMode 重新解释基础通道数。

Collector 只读且需要活动文档。

```powershell
pnpm cli -- build extend_script --path qa/alpha_bit_count
pnpm cli -- check extend_script --path qa/alpha_bit_count --json
```

<!-- END: auto-generated -->
