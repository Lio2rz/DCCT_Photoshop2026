# 架构
<!-- BEGIN: auto-generated -->

本章描述目标技术架构及依赖方向。当前已实现 ExtendScript v1 Schema 与分层开发 CLI；Capability Contract、
Windows ExtendScript 文件执行通道已经实现；Catalog、Resolver、跨平台或 UXP Executor 和 Photoshop Runtime
模块仍未实现。

## 架构策略

目标策略为：

> **Monorepo + Runtime Boundary + Unified Package Metadata**

Monorepo 统一承载 Capability 语义、Package Metadata、请求与结果 Contract、测试语义和文档；
Runtime Boundary 隔离 ExtendScript、UXP Script、UXP Plugin 与 UXP Hybrid Plugin 的源码和生命周期；
Unified Package Metadata 为外部 Automation Framework 提供统一发现视图。

## 四个架构层

### Capability 与 Contract

这一层定义稳定 Capability ID、输入输出语义、Error Code、行为测试和文档。它不依赖任何 Photoshop Runtime。

### Package 与 Metadata

Package 是 Framework 发现、校验和管理的单元。目标 Metadata 描述 Runtime 类型、入口或 Manifest 定位、版本和兼容性；
它不替代 npm `package.json` 或 Adobe `manifest.json`。

### Runtime Implementation

每个 Runtime 保持独立源码和工具链：

- ExtendScript → `.jsx`
- UXP Script → `.psjs`
- UXP Plugin → Plugin Runtime Files → `.ccx`
- UXP Hybrid Plugin → UXP + Native C++ Runtime Files → `.ccx`

同一个 Capability 可以具有多个实现，但同一 `(id, runtime.type)` 必须唯一。

### 外部集成与生命周期

外部系统按职责发现 Package、解析实现、执行 Script，或安装和查询 Plugin。
Script Execution 与 Plugin Installation 是两个独立边界；Plugin 安装完成后仍需由 Photoshop 发现和加载。

## 依赖约束

```text
Capability Contract
    ↓
Package Metadata
    ↓
Runtime-specific Implementation
    ↓
Build / Package Artifact
    ↓
Execute Script  or  Install and Load Plugin
```

- 上层 Contract 不依赖下层 Runtime Code。
- ExtendScript 与 UXP 不共享 Photoshop DOM Implementation、File API、Runtime Globals、Module System、Async Model、
  UI Code 或 Execution Mechanism。
- Loader 必须读取 Metadata，不从目录名或文件名推导身份和入口。
- Plugin Runtime 的 Adobe 配置以 `manifest.json` 为正式来源。
- `dist/` 是构建输出，不是源码事实来源。

## 架构视图

- [组件图](uml/component-diagram.md)：总体组件与外部集成边界。
- [活动图](uml/activity-diagram.md)：Runtime 解析决策。
- [时序图](uml/sequence-diagram.md)：执行、安装与 Contract 时序。
- [部署图](uml/deployment-diagram.md)：Artifact 生命周期。
- [目录结构](directory-structure.md)：目标物理布局。
- [模块划分](module-division.md)：Package 模型和接口职责。

<!-- END: auto-generated -->
