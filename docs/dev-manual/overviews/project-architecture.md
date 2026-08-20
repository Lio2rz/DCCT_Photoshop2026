# 项目架构
<!-- BEGIN: auto-generated -->

目标架构以 Capability 为稳定业务身份，以 Package 为发现与交付单元，
以 Runtime Implementation 承载 Photoshop 侧实现。总体组件关系的唯一图示见[组件图](../structures/uml/component-diagram.md)。

## Capability 与 Runtime Implementation

核心原则是：

> **Capability 表示“做什么”，Runtime Implementation 表示“如何实现”。**

例如，Capability：

```text
photoshop.document.create
```

可以同时具有：

```text
ExtendScript implementation
    └─ create.jsx

UXP Script implementation
    └─ create.psjs
```

不同实现共享：

- Capability ID
- 输入输出语义
- Error Code
- Metadata Protocol
- 测试语义
- 文档

它们不共享 Runtime 源码。ExtendScript 的 ES3、同步 DOM 与 Automation 执行机制，不能被当作 UXP 的 V8、异步和 Modal 模型。

## 目标分层

1. **Capability Layer**：定义稳定 ID、功能语义、请求、结果、错误和行为测试。
2. **Package Metadata / Contract**：描述 Package 版本、Runtime 类型、入口或 Manifest 定位信息以及兼容性。
3. **Runtime Implementations**：分别承载 ExtendScript、UXP Script、UXP Plugin 与 UXP Hybrid Plugin 实现。
4. **External Integration**：发现 Package、解析 Capability、执行 Script，或管理 Plugin 安装状态。
5. **Distribution / Lifecycle**：按照 Artifact 类型进入执行或安装路径。

各层的目标职责与接口见[模块划分](../structures/module-division.md)，目标目录见[目录结构](../structures/directory-structure.md)。

## Runtime Resolution

同一个 Capability 可以具有多个 Runtime Implementation。目标 Resolver 根据下列信息选择实现：

- Capability ID
- Photoshop Version
- Runtime Availability
- Execution Channel
- Policy

当调用方要求第三方桌面外部直接执行，且当前只有受支持的 ExtendScript Automation 通道时，
解析结果应保持 ExtendScript 路径。在正式、稳定且受支持的 UXP Script 外部调用机制得到确认以前，
不进行 ExtendScript 到 UXP Script 的透明 Runtime 自动切换，
也不把 `.psjs` 交给 `DoJavaScript` 或 `DoJavaScriptFile`。

完整决策流程见[活动图](../structures/uml/activity-diagram.md)。

## 依赖方向

- Capability Contract 不依赖具体 Runtime。
- Runtime Implementation 依赖 Capability Contract，但不同 Runtime 之间不互相依赖源码。
- Catalog 与 Resolver 读取项目 Metadata，不从物理目录名推导稳定身份或入口。
- Script Executor 不承担 Plugin 安装；Plugin Installer 不承担 Script 执行或 Plugin Command 执行。
- Photoshop Plugin Runtime 以 Adobe `manifest.json` 为正式配置来源；项目 Metadata 不取代 Adobe Manifest。

这些接口均为目标设计，不是已存在的公共 API。

<!-- END: auto-generated -->
