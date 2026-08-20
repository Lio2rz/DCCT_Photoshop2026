# ExtendScript 到 UXP 的迁移
<!-- BEGIN: auto-generated -->

路线图的核心不是把 ExtendScript 源码自动编译成 UXP，而是在保持现有 Capability Identity 和业务语义的前提下，为同一 Capability 增加经过验证的 UXP Implementation。

## ExtendScript 到 UXP 的迁移原则

> **Reuse Contract, not Runtime Code.**

```mermaid
flowchart TB
    Capability["Capability Specification"]

    Capability --> Contract["Request / Result Contract"]
    Capability --> Errors["Error Codes"]
    Capability --> Tests["Behavior Tests"]

    Contract --> ES["ExtendScript Implementation"]
    Contract --> UXP["UXP Implementation"]

    ES --> JSX[".jsx"]
    UXP --> PSJS[".psjs"]
```

可以共享：

```text
Capability ID
Request Schema
Result Schema
Error Code
Functional Semantics
Test Cases
Documentation
```

不应直接共享：

```text
Photoshop DOM implementation
File API
Runtime globals
Module System
Async Model
UI Code
Execution Mechanism
```

UXP 的异步 JavaScript、`executeAsModal`、`batchPlay`、UXP DOM、Permission 与 Lifecycle 必须重新评估，
不能把 ExtendScript 同步 DOM 调用机械翻译为 UXP DOM 调用。

## Forward Compatibility

本项目中的 UXP 前向兼容表示：

> 目标架构允许同一个 Photoshop Capability 在未来新增 UXP Implementation，而无需重新定义 Capability Identity、Package Protocol 和业务语义。

它不表示：

```text
ExtendScript source
    → automatically compile
    → UXP source
```

也不表示 `DoJavaScript` 或 `DoJavaScriptFile` 可以执行：

```text
.psjs
.ccx
```

更不表示：

```text
.ccx
```

是一个 Script Artifact。

## Runtime 切换约束

已审阅的公开 Photoshop UXP Script 资料没有给出与 ExtendScript Automation / COM 等价的第三方桌面外部调用 API。
因此，在正式、稳定并受支持的 UXP Script 外部调用机制得到确认以前：

- 不进行 ExtendScript 到 UXP Script 的透明 Runtime 自动切换。
- 不把 `.psjs` 交给 `DoJavaScript` 或 `DoJavaScriptFile`。
- 不实现未经 Adobe 定义的 `DoUxpJavaScript`。
- 可以保留目标接口边界，但必须将其标为 Reserved / TBD。

Runtime 解析流程见[活动图](../../structures/uml/activity-diagram.md)，
异步与 Modal 风险见[技术难点](../../technical-challenges/technical-challenges.md)。

<!-- END: auto-generated -->
