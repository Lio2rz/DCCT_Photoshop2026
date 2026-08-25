# host_result_rule
<!-- BEGIN: auto-generated -->

## 身份与文件

| 项目 | 值 |
| --- | --- |
| Package | `example/host_result_rule` |
| Capability ID / Rule ID | `photoshop.example.host_result_rule` |
| Entry | `host_result_rule.jsx` |
| Host | Photoshop 23.0 及以上 |
| Interactive | `false` |
| Checker | `host.version` |
| Severity / Target | `Error` / `application` |
| Parameters | 无 |

源码：[JSX](../../../../../extend_script/src/example/host_result_rule/host_result_rule.jsx) ·
[Metadata](../../../../../extend_script/src/example/host_result_rule/package.metadata.json) ·
[Rule](../../../../../extend_script/src/example/host_result_rule/rule.json)

## Collector 负载

JSX 读取当前 `app.version` 并返回字符串事实：

```json
{
  "actual": "26.11.0",
  "evidence": []
}
```

`26.11.0` 只是某次 Photoshop Host 的示例值；真实输出始终取当前应用版本。Collector 不比较版本，也不生成
最终文案。它没有 `#target photoshop`，因为仓库 COM 调用已经绑定目标应用。

## Rule 与仓库 Host

Manifest 使用 `host.version` Checker，并断言：

```json
{
  "op": "gte",
  "value": "26.0"
}
```

Checker 按点分版本比较 `actual`。满足时为 `pass/right`，否则为 `fail/error`。该断言是业务规则；Metadata
中的 Photoshop 23.0 则决定 JSX 是否允许执行，两者不能互换。

这个 Package 说明 Rule 目录的最小文件边界，但 Create 命令不会生成它。新 Rule Package 仍必须手工增加
Metadata `category`、`rule.json`、Checker Registry、`validateActual/evaluate` 和测试。发行 ZIP 不包含
Checker 源码，独立 Rule Host 必须随自身实现提供 `host.version` 等注册项。

## 构建与检查

Example Rule 不参与无选择器的默认批量 Check，必须显式选择：

```powershell
pnpm cli -- build extend_script --path example/host_result_rule
pnpm cli -- check extend_script --path example/host_result_rule --json
```

该 Collector 只读、非交互，重复输出只随当前 Host 版本变化。

<!-- END: auto-generated -->
