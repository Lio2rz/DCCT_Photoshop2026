# 工具链
<!-- BEGIN: auto-generated -->

本页记录各 Runtime 的目标开发、构建、调试和打包工具。除 Adobe 工具的既有能力外，Python Builder、Validator 和 Node Build 配置尚未在仓库中实现。

## ExtendScript Toolchain

```mermaid
flowchart LR
    VS["VS Code"]
    Typings[".d.ts"]
    Debugger["ExtendScript Debugger"]
    Source["Native ES3 JSX"]
    Python["Python Builder"]
    Dist["dist"]
    Photoshop["Photoshop"]

    Typings --> VS
    Source --> VS
    VS --> Debugger --> Photoshop
    Source --> Python --> Dist
```

| Tool | 职责 |
| --- | --- |
| VS Code | 编辑 |
| `.d.ts` | IDE 类型信息 |
| ExtendScript Debugger | Photoshop Host 调试；采用前需验证具体扩展和目标版本 |
| Python | 规划中的 Build / Validate / Package / Test |
| JSX | Photoshop 实际 Runtime Code |

`.d.ts` 不参与 Runtime Build，Python 不属于 Photoshop Runtime。最终 ExtendScript Package 不依赖：

```text
Python
Poetry
pip
Node.js
npm
TypeScript
```

ExtendScript Build Tool 的目标步骤是 Discover Packages、Validate Structure、Validate Metadata、Validate ES3 Policy、Resolve `.jsxinc`、Bundle JSX、Generate `dist/` 和 Validate Output。

## UXP Script Toolchain

推荐开发栈：

```text
VS Code
TypeScript
Node.js Toolchain
UXP Developer Tool
```

UXP Script 的 Type Check、Bundle/Transform、`.psjs` 与 Metadata 组合流程以[开发](../development.md#uxp-script)为权威来源，本页不复制其 Build Pipeline 图。

TypeScript 与 Node.js 只属于开发和 Build Toolchain；最终 Runtime Artifact 是 `.psjs`。UXP Developer Tool 可用于 Adobe 文档所支持的脚本调试入口，但不应由此推导出第三方外部执行 API。

## UXP Plugin Toolchain

```mermaid
flowchart LR
    VS["VS Code"]
    TS["TypeScript"]
    Node["Node Toolchain"]
    Manifest["Adobe manifest.json"]
    Build["Plugin Build"]
    UDT["UXP Developer Tool"]
    CCX[".ccx"]

    VS --> TS
    TS --> Node --> Build
    Manifest --> Build
    Build --> UDT --> CCX
```

UXP Developer Tool 用于创建、加载、调试和打包 UXP Plugin。源码构建结果与 UDT 的 `.ccx` Package 操作属于不同步骤。

新 Plugin 的 Manifest v5 示例及版本约束以[配置](../../getting-started/configuration.md#adobe-manifest-v5)为权威来源。选择前必须核对目标 Photoshop/UXP Host 的完整支持版本与 Permissions/API 需求；不能把推荐值当成无条件最低基线。

## UXP Hybrid Toolchain

Hybrid 在 UXP Plugin Toolchain 上增加 Native C++ 编译和链接：

```text
UXP JavaScript / TypeScript
    +
Native C++
    ↓
Hybrid Build
    ↓
Plugin Runtime Files
    ↓
UXP Developer Tool Package
    ↓
.ccx
```

具体 C++ SDK、编译器、平台架构和签名要求必须在引入首个 Hybrid Package 时依据目标 Adobe SDK 固定；当前文档不虚构尚未选定的版本。

## 安装与执行工具不是 Build Tool

- Photoshop Automation/COM 的 `DoJavaScript` 或 `DoJavaScriptFile` 属于 ExtendScript Execute Channel。
- Photoshop、Action、拖放和 UDT Debug 是 Adobe 文档列出的 UXP Script Invocation/Debug Channel。
- Creative Cloud Desktop 与 UPIA 属于 Plugin Install/Management Channel。
- UPIA 的路径、命令、退出码与平台支持必须以官方安装文档为准，代码不得硬编码安装位置。

这些工具不得合并为一个含混的 `IPhotoshopExecutor`。

<!-- END: auto-generated -->
