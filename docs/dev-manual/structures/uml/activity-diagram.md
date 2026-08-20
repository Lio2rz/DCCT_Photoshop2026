# 活动图
<!-- BEGIN: auto-generated -->

## Runtime Resolution

同一个 Capability 可以具有多个目标 Runtime Implementation。Resolver 必须根据真实 Execution Channel 和 Runtime Availability 做出明确选择。

```mermaid
flowchart TD
    Request["photoshop.document.create"]
    Resolver["Capability Resolver"]

    Request --> Resolver

    Resolver --> ESCheck{"External direct execution required?"}
    ESCheck -->|Yes| ES["ExtendScript"]
    ES --> JSX["create.jsx"]
    JSX --> DoJS["DoJavaScript / DoJavaScriptFile"]

    ESCheck -->|No| UXPCheck{"Supported UXP invocation available?"}
    UXPCheck -->|Yes| UXP["UXP Script"]
    UXP --> PSJS["create.psjs"]

    UXPCheck -->|No| Unsupported["No compatible runtime"]
```

`DoJavaScript` 与 `DoJavaScriptFile` 分别接收脚本文本与脚本文件路径。二者都只能表示 ExtendScript 执行通道。

已审阅的公开 Photoshop UXP Script 资料列出 Photoshop 用户入口和 UXP Developer Tool 调试入口，
但没有给出与 ExtendScript Automation / COM 等价的第三方桌面外部调用 API。在该机制得到正式确认以前：

> 不进行 ExtendScript 到 UXP Script 的透明 Runtime 自动切换。

Resolver 的输入和目标职责见[模块划分](../module-division.md)，
迁移策略见[ExtendScript 到 UXP 的迁移](../../best-practices/development-practices/extend_script-to-uxp-migration.md)。

<!-- END: auto-generated -->
