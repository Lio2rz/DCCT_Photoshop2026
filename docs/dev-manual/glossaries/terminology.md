# 术语表
<!-- BEGIN: auto-generated -->

## Capability

表示“该功能是什么”的稳定身份和业务语义，例如 `photoshop.document.create`。Capability 包含 Request、Result、Error Code、Functional Semantics、Test Cases 和文档，不绑定某个 Runtime。

## Capability ID

Capability 的机器可读稳定身份，推荐格式为 `photoshop.<group>.<capability>`。Physical Path、目录名、文件名和本地化 Display Name 都不能代替它。

## Runtime

执行或加载 Photoshop 自动化代码的技术环境。本项目区分 ExtendScript、UXP Script、UXP Plugin 与 UXP Hybrid Plugin。

## Runtime Implementation

某个 Capability 在一个明确 Runtime 中的实现。由 `(id, runtime.type)` 唯一确定，拥有独立源码、Photoshop API、构建、执行或安装流程。

## Runtime Boundary

用于隔离 Photoshop DOM Implementation、File API、Runtime Globals、Module System、Async Model、UI Code、Execution Mechanism 和 Build Pipeline 的边界。

## ExtendScript

Adobe 的旧式 JavaScript Runtime；本项目按 ES3 兼容策略开发，交付 `.jsx`。外部集成必须区分执行脚本文本的 `DoJavaScript` 与执行脚本文件的 `DoJavaScriptFile`。

## UXP Script

在 Photoshop UXP/V8 环境运行的 standalone `.psjs` 脚本。它属于 Script Lifecycle，不使用 Plugin `manifest.json`，不打包为 `.ccx`，也不进入 CCD/UPIA Install。

## UXP Plugin

由 Adobe `manifest.json` 描述、构建后打包为 `.ccx`、安装后由 Photoshop 加载的插件。它属于 Plugin Lifecycle，不是直接执行的脚本文件。

## UXP Hybrid Plugin

UXP Plugin 与 Native C++ Library 的组合，用于 Native 计算或现有 Native Pipeline 集成；不是 UXP 与 ExtendScript 的混合。

## Automation Package

本项目统一管理的逻辑交付单元，可分为 Script Package 和 Plugin Package。它组合 Runtime Artifact、自定义 Metadata、Capability 身份和验证规则。

## Script Package

交付 `.jsx` 或 `.psjs` 并进入 Script Execution 的 Package，不经过插件安装。

## Plugin Package

交付 `.ccx` 并进入 Package、Install、Load 生命周期的 Package。

## Package Root

Metadata 相对路径解析的根。Script 的 `runtime.entry` 相对于最终 Package Root；Plugin 的 `runtime.manifest` 在目标草案中只相对于 Source Package Root。

## Source Package Root

包含源码/构建期 `package.metadata.json`、Adobe `manifest.json`、npm `package.json` 和源码目录的插件根目录。

## Distribution Package

正式交付给外部系统的目录。Script Distribution 包含 Script Artifact 与 Sidecar；Plugin Distribution 包含 `.ccx` 与外置 Sidecar。

## Artifact

Build 或 Package 产生的可交付结果：`.jsx`、`.psjs` 或 `.ccx`。Artifact 类型决定其进入 Execute 还是 Install Lifecycle。

## Sidecar Metadata

位于 Runtime/Install Artifact 外部、供 Automation Framework 读取的 `package.metadata.json`。它不属于 Adobe `.ccx` 内部格式。

## `package.metadata.json`

项目自定义的 Automation Package/Capability Metadata 草案。Photoshop UXP 不把它当作 Adobe Manifest。

## npm `package.json`

Node.js、npm 和 TypeScript Build Toolchain 的配置文件，不承载本项目的 Automation Package Metadata。

## Adobe `manifest.json`

UXP Plugin Runtime 的正式 Manifest，描述 Adobe Plugin ID、Version、Host、Entrypoints、Permissions 等信息，不能被自定义 Metadata 替代。

## Group

Package 的逻辑分类，例如 `document`、`layer`、`selection`、`channel`、`color`、`export`。Group 参与推荐 Capability ID，但物理目录仍不是稳定身份。

## Build

把开发源码转换为 Runtime 或 Distribution Artifact，例如 bundle `.jsxinc` 为 `.jsx`，或把 TypeScript 转换为 `.psjs`/Plugin Runtime Files。

## Package

把 UXP Plugin Runtime Files 创建为正式 `.ccx` 安装包。它不同于源码 Build 和插件 Install。

## Install

由 CCD/UPIA 把 `.ccx` 注册为已安装 Plugin。Install Success 不等于 Plugin Command Executed。

## Execute

把 Script Artifact 交给对应 Script Runtime。ExtendScript 文本和文件分别对应 `DoJavaScript` 与 `DoJavaScriptFile`；UXP Script 只能使用 Adobe 支持的调用入口。

## Load

Photoshop 发现并加载已安装 UXP Plugin/Hybrid Plugin 的 Host 生命周期阶段。

## `DoJavaScript`

Photoshop Automation 中执行脚本文本的 ExtendScript API。不能把 `.jsx` 文件路径、`.psjs` 或 `.ccx` 不加区分地传入该语义。

## `DoJavaScriptFile`

Photoshop Automation 中执行 ExtendScript 文件的 API。用于文件路径时应与 `DoJavaScript` 明确区分。

## UPIA

Adobe Unified Plugin Installer Agent，属于 UXP Plugin 的安装和管理通道。具体 install/remove/list 命令、位置、退出码和适用版本必须以官方文档为准；它不执行 Plugin Command。

## Non-interactive Execution

外部自动化 Script 不依赖 `alert()`、`confirm()`、`prompt()` 作为正常控制流的执行模式。Metadata `interactive` 省略时目标默认值为 `false`。

## Modal Boundary

Photoshop UXP 中由 `executeAsModal` 等 API 形成的状态修改边界。迁移时必须结合异步模型、DOM、batchPlay、Permissions 和 Lifecycle 重新设计。

## Compatibility

Metadata 或 Adobe Manifest 声明的 Host 支持范围。未声明 `maxVersion` 不表示已验证未来全部版本。

## Tested Versions

真实完成 Photoshop Host Test 的版本集合，不能代替或扩大 Compatibility 声明。

## Self-contained Artifact

不依赖源码树 `_shared/`、`lib/`、`typings/` 或开发工具的最终 Script Artifact。

## Forward Compatibility

允许未来为同一 Capability 新增 UXP Implementation，而不重新定义 Identity、Package Protocol 和业务语义；不表示 ExtendScript 能自动编译为 UXP，也不表示 `DoJavaScript` 可以执行 `.psjs` 或 `.ccx`。

<!-- END: auto-generated -->
