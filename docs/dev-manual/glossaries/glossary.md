# 词汇表
<!-- BEGIN: auto-generated -->

本词汇表统一 README 中的 Photoshop Automation、Package、Runtime、Metadata、生命周期和交付术语。术语的规范定义见[术语表](terminology.md)，缩写展开见[常用缩写](common-abbreviations.md)。

## 使用原则

- Capability 与 Runtime Implementation 不得互换。
- Script、Plugin 与 Package 不得仅按“都是 JavaScript”合并。
- Build、Package、Install、Execute 和 Load 是不同操作。
- Compatibility 与 Tested Versions 分别描述声明范围和实际测试覆盖。
- `package.metadata.json`、npm `package.json`、Adobe `manifest.json` 分属不同体系。
- `.jsx`、`.psjs`、`.ccx` 表示不同 Runtime/Lifecycle 的 Artifact。
- Physical Path、目录名和 Display Name 都不是稳定 Capability Identity。

## 快速对照

| 术语 | 最短定义 |
| --- | --- |
| Capability | 稳定描述“做什么”的功能身份 |
| Runtime Implementation | 在一个明确 Runtime 中实现 Capability 的代码和 Artifact |
| Automation Package | Runtime Artifact、Metadata 及交付约束的逻辑单元 |
| Script Package | 可进入 Script Execution Lifecycle 的 `.jsx` 或 `.psjs` Package |
| Plugin Package | 需要 Package/Install/Load Lifecycle 的 `.ccx` Package |
| Sidecar Metadata | 与 Artifact 一同交付、供 Automation Framework 读取的外置 Metadata |
| Runtime Boundary | 隔离源码、API、模块、异步、文件和执行模型的边界 |
| Host Test | 在明确 Photoshop 版本中执行或加载真实 Artifact 的测试 |

## 核心关系

```text
Capability
    → one or more Runtime Implementations

Runtime Implementation
    → Runtime-specific Source
    → Runtime-specific Build Pipeline
    → Runtime-specific Artifact

Artifact
    → Script Execute
      or
    → Plugin Install and Load
```

<!-- END: auto-generated -->
