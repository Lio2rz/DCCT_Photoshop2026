# 部署
<!-- BEGIN: auto-generated -->

> 状态：目标设计。本文定义 Build、Package、Install 与 Execute 的边界；这些流水线尚未落地。

## 生命周期总览

完整生命周期图由[部署图](../structures/uml/deployment-diagram.md)维护；本页只定义部署操作的输入、输出与边界。

项目必须严格区分四种操作：

| 操作 | 输入 | 输出或结果 | 适用对象 |
|---|---|---|---|
| Build | 开发源码 | Runtime Files 或 Distribution Artifact | 全部 Runtime |
| Package | Plugin Runtime Files | `.ccx` | UXP Plugin、UXP Hybrid Plugin |
| Install | `.ccx` | Installed Plugin | UXP Plugin、UXP Hybrid Plugin |
| Execute | Script Artifact 或已加载插件命令 | Runtime Result | `.jsx`、`.psjs` 或已安装插件 |

## Build

将开发源码转换为 Runtime 或 Distribution Artifact：

```text
ExtendScript source
    → .jsx

TypeScript UXP Script
    → .psjs

TypeScript UXP Plugin
    → Plugin Runtime Files
```

## Package

将 Plugin Runtime Files 创建为正式插件安装包：

```text
UXP Plugin Files
    ↓
UXP Developer Tool
    ↓
.ccx
```

Adobe Photoshop UXP 文档将 `.ccx` 作为插件分发格式，并说明 UXP Developer Tool 的 Package 操作。依据：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/distribution/packaging-your-plugin/index.md#L4-L39`。

## Install

仅 Plugin 进入 Install Lifecycle：

```text
.ccx
    ↓
Creative Cloud Desktop
        or
Unified Plugin Installer Agent
    ↓
Installed Plugin
```

`.ccx` 可以通过 Creative Cloud 应用安装。依据：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/distribution/distribution-options/index.md#L17-L17`。

## Execute

Script Artifact 进入对应 Script Runtime，不经过插件安装流程。

目标 ExtendScript 外部执行链为：

```text
External Caller
    ↓
Photoshop Automation / COM
    ↓
Resolve input form
    ├─ JavaScript source string → DoJavaScript
    └─ .jsx file path          → DoJavaScriptFile
    ↓
ExtendScript Runtime
```

`DoJavaScript` 与 `DoJavaScriptFile` 的参数语义依据：`cep-resources@ab5e4e3e53a42fad08e1225a22a991bb1ffe73f6:Documentation/Product specific Documentation/Photoshop Scripting/photoshop-vbs-ref-2020.pdf#p.18`。

这是 Script Execution，而不是 Plugin Installation。

<!-- README source: L160-L259 -->
<!-- END: auto-generated -->
