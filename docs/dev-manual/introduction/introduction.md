# 介绍
<!-- BEGIN: auto-generated -->

本项目用于开发、组织、验证、构建、交付和管理 Adobe Photoshop 自动化与扩展能力。当前内容定义目标架构，尚不代表相关工程骨架、工具链或 Runtime 实现已经落地。

## Runtime 范围

项目同时面向以下 Photoshop Runtime / Extensibility 模型：

### ExtendScript

- Runtime Artifact 为 `.jsx`。
- 运行环境是 ES3（ECMAScript 3）兼容 Runtime。
- 目标用途是保留外部程序通过 Photoshop Automation / COM 执行自动化脚本的现有能力。
- `DoJavaScript` 接收脚本文本；需要按文件路径执行时应明确使用 `DoJavaScriptFile`，不能混淆两者的输入语义。

### UXP Script

- Runtime Artifact 为 `.psjs`。
- 使用 UXP / V8 JavaScript Runtime。
- 用于现代 Photoshop 单文件脚本。
- 已审阅的公开资料列出了 Photoshop 用户入口与 UXP Developer Tool 调试入口，
  但没有给出与 ExtendScript Automation / COM 等价的第三方桌面外部调用 API；
  因此目标架构不提供伪造的外部执行实现。

### UXP Plugin

- 使用 JavaScript / TypeScript 与 UXP。
- 由 Adobe `manifest.json` 描述 Plugin Runtime。
- Plugin Runtime Files 通过 UXP Developer Tool 打包为 `.ccx`。
- `.ccx` 由 Creative Cloud Desktop（CCD）或 Unified Plugin Installer Agent（UPIA）安装，安装成功不等于某个 Plugin Command 已被执行。

### UXP Hybrid Plugin

- 由 UXP JavaScript / TypeScript 与 Native C++ Library 组成。
- 沿用 UXP Plugin 生命周期以及 `.ccx` 分发、安装模型。
- Hybrid 不表示 UXP 与 ExtendScript 源码混合。

## 为什么必须隔离 Runtime

ExtendScript 是旧式 ES3 JavaScript Runtime，UXP 使用现代 V8 JavaScript Runtime。
两者在语言能力、Photoshop API、异步模型、执行上下文、文件访问和模块系统上存在明显差异。
因此，目标设计不尝试共享 Runtime 源码或统一编译链。

项目采用：

> **Monorepo + Runtime Boundary + Unified Package Metadata**

在仓库级统一管理 Capability、Package Metadata、请求与结果协议以及测试语义；ExtendScript 与 UXP 的源码、构建、执行和安装生命周期保持相互独立。

后续阅读：[概述](../overviews/overview.md)、[项目架构](../overviews/project-architecture.md)、
[工程基线](../development/engineering-baseline/engineering-baseline.md)。

<!-- END: auto-generated -->
