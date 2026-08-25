# C02 ps_version
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/ps_version` / `photoshop.qa.ps_version` |
| Checker | `photoshop.qa.psVersion` |
| Category / Severity / Target | `Host` / `Warning` / `application` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |

源码：[JSX](../../../../../extend_script/src/qa/ps_version/ps_version.jsx) ·
[Metadata](../../../../../extend_script/src/qa/ps_version/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/ps_version/rule.json)

## Photoshop API 契约

- `app.version` 对应 COM `Application.Version`，是只读字符串，返回当前 Photoshop 的完整版本号。
- `String(app.version).split(".")` 和 `Number(...)` 属于 ES3 Runtime；Collector 只把第一段规范化为
  `majorVersion`，同时原样保留完整 `version`。
- 此项不读取 `app.activeDocument`，因此没有打开文档也能执行。Rule 中的 CC 标签映射属于 Node Checker，
  不是 Photoshop 版本 API，也不会反向改变 Host。

API 基线为 *Adobe Photoshop JavaScript Object Reference 2020* 的 `Application.version`（p.47）。
`minHostVersion: 13.0` 与用户选择的目标版本是两类约束；前者不是严格兼容声明。

## 执行负载

Collector 直接读取 `Application.Version`，不要求活动文档：

```json
{
    "actual": {
        "majorVersion": 27,
        "version": "27.0.0"
    },
    "evidence": [
        {"kind": "fact", "source": "Application.version", "value": "27.0.0"}
    ]
}
```

`majorVersion` 是完整版本字符串第一个点分段的数值。

## 参数与映射

`targetMajorVersion` 是结构化 select 的语义值，默认 `27`。请求直接传 Photoshop 主版本，不传 Option 索引：

| 参数值 | 标签 |
| ---: | --- |
| 27 | CC2026 |
| 26 | CC2025 |
| 25 | CC2024 |
| 24 | CC2023 |
| 23 | CC2022 |
| 22 | CC2021 |
| 21 | CC2020 |
| 13 | CS6 |

请求值必须匹配一个 Manifest Option；旧参数名、错误类型或未注册值在参数预检阶段形成 error，且不调用
Photoshop Executor。

## Checker 判定

`majorVersion` 等于 `targetMajorVersion` 时为 `pass/right`，否则为 `fail/warn` 并返回当前完整版本和修改建议。
该 Package 只读且不依赖文档状态。

```powershell
pnpm cli -- build extend_script --path qa/ps_version
pnpm cli -- check extend_script --path qa/ps_version --json
```

<!-- END: auto-generated -->
