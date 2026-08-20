# 工程基线
<!-- BEGIN: auto-generated -->

工程基线采用 **Monorepo + Runtime Boundary + Unified Package Metadata**。当前内容是目标架构；仓库尚未实现下述 Runtime Package、构建器、Schema 和集成接口。

## 四类 Runtime

```mermaid
flowchart TB
    Root["Adobe Photoshop Automation"]

    Root --> Capability["Capability Layer"]
    Root --> Metadata["Package Metadata / Contract"]
    Root --> Runtime["Runtime Implementations"]

    Runtime --> ES["ExtendScript"]
    Runtime --> UXPS["UXP Script"]
    Runtime --> UXPP["UXP Plugin"]
    Runtime --> UXPH["UXP Hybrid Plugin"]

    ES --> ESArtifact[".jsx"]
    UXPS --> UXPSArtifact[".psjs"]
    UXPP --> UXPPArtifact[".ccx"]
    UXPH --> UXPHArtifact[".ccx"]
```

| Package | Runtime | Artifact | 是否安装 |
| --- | --- | --- | --- |
| ExtendScript | ExtendScript / ES3 | `.jsx` | 否 |
| UXP Script | UXP / V8 | `.psjs` | 否 |
| UXP Plugin | UXP / V8 | `.ccx` | 是 |
| UXP Hybrid Plugin | UXP / V8 + Native C++ | `.ccx` | 是 |

## Capability 与 Implementation

> Capability 表示“做什么”，Runtime Implementation 表示“如何实现”。

```mermaid
flowchart TB
    Capability["photoshop.document.create"]
    Capability --> ES["ExtendScript Implementation"]
    Capability --> UXP["UXP Script Implementation"]
    ES --> JSX["create.jsx"]
    UXP --> PSJS["create.psjs"]
```

两种实现共享 Capability ID、输入输出语义、Error Code、Metadata Protocol、测试语义和文档；不共享 Runtime 源码。

## Package 抽象

Automation Package 到 Script/Plugin 及四类 Runtime 的权威划分见[模块划分](../../structures/module-division.md#automation-package-模型)。本页只保留工程基线，不复制模块模型图。

## 生命周期基线

Build、Package、Install、Execute 与 Load 的权威流程和 Domain Operation 处理规则见[部署流程](../../deploy/deployment-process.md#处理规则)；安装结果与命令执行的边界见[安装结果边界](../../deploy/deployment-process.md#安装结果边界)。

工程基线只要求 Runtime Implementation 不得跨越这些边界复用执行或安装通道。

## 稳定身份与解析

- Physical Path 不作为 Package Identity。
- Capability ID 独立于 Runtime。
- `(id, runtime.type)` 唯一确定 Runtime Implementation。
- Catalog 读取 Metadata，不依据目录名猜测 Entry。
- Resolver 依据 Capability ID、Photoshop Version、Runtime Availability、Execution Channel 和 Policy 选择实现。
- 未确认正式 UXP Script 外部调用渠道前，不执行 ExtendScript → UXP Script 的透明自动切换。

## 发行基线

- `src/` 是 Source of Truth；`dist/` 是正式 Distribution Output。
- `.jsx` 与 `.psjs` Package 配有外置 `package.metadata.json`。
- `.ccx` 是 Adobe Plugin Install Artifact；本项目的 `package.metadata.json` 作为外置 Sidecar。
- Script 最终应尽可能 Self-contained。
- Compatibility 与 Tested Versions 分别管理。
- Plugin Runtime Metadata 以 Adobe `manifest.json` 为正式来源。

<!-- END: auto-generated -->
