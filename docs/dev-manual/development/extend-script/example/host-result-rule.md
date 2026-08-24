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

JSX 读取 `app.version` 并返回字符串形式的版本事实：

```json
{
    "actual": "26.11.0",
    "evidence": []
}
```

Collector 不比较版本，也不生成最终文案。它没有 `#target photoshop`，原因与 `hello_world` 相同：COM 调用
已经绑定 Photoshop。

## Rule 作用

Manifest 声明 Windows 平台、application 目标和 `host.version` Checker，并使用：

```json
{
    "op": "gte",
    "value": "26.0"
}
```

Checker 按点分版本比较 `actual` 与 `26.0`。满足时返回 `pass/right`，否则返回 `fail/error`。这里的断言是
业务规则；Metadata 中的 Photoshop 23.0 最低版本则决定 JSX 是否允许执行，两者不能互换。

## 执行

Example Rule 不参与默认批量检查，必须显式选择：

```powershell
pnpm cli -- build extend_script --path example/host_result_rule
pnpm cli -- check extend_script --path example/host_result_rule --json
```

该 Collector 只读、非交互且不修改 Photoshop 状态；重复执行返回值仅随 Host 版本变化。

<!-- END: auto-generated -->
