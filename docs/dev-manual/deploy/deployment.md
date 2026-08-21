# 部署
<!-- BEGIN: auto-generated -->

> 状态：ExtendScript Build 与 Script Package 已实现；Plugin Package、Install 与 Execute 仍是目标设计。

## 生命周期总览

完整生命周期图由[部署图](../structures/uml/deployment-diagram.md)维护；本页只定义部署操作的输入、输出与边界。

项目必须严格区分四种操作：

| 操作 | 输入 | 输出或结果 | 适用对象 |
|---|---|---|---|
| Build | 开发源码 | Runtime Files 或 Runtime Artifact | 全部 Runtime |
| Package | Runtime Artifact 与 Metadata | ExtendScript 聚合 ZIP、Script Package 目录或 `.ccx` | 全部 Runtime，工具边界不同 |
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

ExtendScript Package 由仓库 TypeScript CLI 将非 `example` 组的构建目录聚合为一个 ZIP：

```text
extend_script/build/<group>/<package>/
    self-contained .jsx
    package.metadata.json
    ↓
extend_script/dist/extend_script.zip
    <group>/<package>/...
```

该目录不是压缩包或安装包。UXP Plugin Package 则由 UDT 将 Plugin Runtime Files 创建为正式安装包：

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
