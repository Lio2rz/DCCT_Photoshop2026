# 工程基线
<!-- BEGIN: auto-generated -->

工程基线采用 **Monorepo + Runtime Boundary + Unified Package Metadata**。ExtendScript v1 Schema 与开发 CLI
已经实现，Windows ExtendScript 文件执行通道也已落地；其余 Runtime Package、Contract、跨平台或 UXP
Executor 和集成接口仍是目标架构。

## 开发技术基线

- `src/`、`extend_script/` 与 `uxp/` 保持为仓库根级目录；根级 TypeScript CLI 位于 `src/`，
  不得把两个 Runtime 目录移入 `src/`。
- Node.js 24 LTS 运行仓库级 Create、Validate、Build、Execute、Package 与开发检查；不负责 UXP `.ccx`
  Package 或 Install。
- pnpm Workspace 管理 Monorepo 依赖、脚本与单一 Lockfile。
- TypeScript 用于 UXP 源码与 Node 工具；ExtendScript 保持原生 ES3 `.jsx` / `.jsxinc`，只借助 TypeScript Language Service 和 `typings/*.d.ts` 做 `noEmit` 静态检查。
- Distribution Output 保持 Runtime-local：`extend_script/dist/`、`uxp/scripts/dist/` 以及各 Plugin/Hybrid 项目自己的 `dist/`；不得合并为根级 `dist/`。
- Node.js、pnpm 与 TypeScript 是主要工程基线；仓库工具统一实现为 `src/cli.ts` 根级 TypeScript CLI，
  且任何构建工具都不得成为 Runtime 依赖。

根 Workspace、Lockfile、TypeScript 配置、ExtendScript v1 Schema 与 CLI 已落地；Runtime 实现和集成接口仍是目标设计。
环境分层见[环境](../../environments/environment.md)，完整工具职责见[工具链](toolchain.md)。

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

- Runtime Source of Truth 分别位于 `extend_script/src/`、`uxp/scripts/src/` 和各 Plugin/Hybrid 项目的 `src/`；正式输出位于对应 Runtime 子树的 `dist/`。
- `.jsx` 与 `.psjs` Package 配有外置 `package.metadata.json`。
- `.ccx` 是 Adobe Plugin Install Artifact；本项目的 `package.metadata.json` 作为外置 Sidecar。
- Script 最终应尽可能 Self-contained。
- Compatibility 与 Tested Versions 分别管理。
- Plugin Runtime Metadata 以 Adobe `manifest.json` 为正式来源。

<!-- END: auto-generated -->
