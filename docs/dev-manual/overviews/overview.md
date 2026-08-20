# 概述
<!-- BEGIN: auto-generated -->

当前仓库以设计文档为主。下列目标描述项目希望建立的约束，不表示对应 Package Loader、Schema、构建脚本、安装器或 Runtime 已经实现。

## 设计目标

1. 为大量 Photoshop 自动化能力建立统一的目录和 Package 规范。
2. 为外部程序提供稳定的 Capability ID 和 Package Metadata。
3. 明确区分 ExtendScript、UXP Script、UXP Plugin 和 UXP Hybrid Plugin。
4. 明确区分以下生命周期操作：
   - Build
   - Package
   - Install
   - Execute
   - Load / Runtime
5. 保持当前 ExtendScript 自动化能力稳定，同时为未来 UXP 迁移保留明确边界。
6. 避免将 ExtendScript 与 UXP Runtime 源码强行混合。
7. 避免将项目自定义 Metadata 与 npm `package.json`、Adobe UXP `manifest.json` 混淆。
8. 保证最终交付 Artifact 可以被外部 Automation Framework 稳定发现、校验和管理。

## 目标设计的核心边界

- Capability 表示“做什么”，Runtime Implementation 表示“如何实现”。
- `.jsx` 与 `.psjs` 是 Script Execution Artifact；`.ccx` 是 Plugin Installation Artifact。
- Build、Package、Install、Execute 与 Load / Runtime 是不同的 Domain Operation。
- 自定义 `package.metadata.json`、npm `package.json` 和 Adobe `manifest.json` 分属不同体系。
- Physical Path 不能作为稳定 Package Identity；稳定身份来自 Metadata。
- ExtendScript 到 UXP 的迁移复用 Contract，而不是复用 Runtime Code。

## 阅读路径

- 架构关系见[项目架构](project-architecture.md)。
- 完整目标目录见[目录结构](../structures/directory-structure.md)。
- 生命周期图见[部署图](../structures/uml/deployment-diagram.md)。
- Metadata 草案见[配置](../getting-started/configuration.md)。
- 迁移边界见[ExtendScript 到 UXP 的迁移](../best-practices/development-practices/extend_script-to-uxp-migration.md)。
- 原文事实、修订和去向见[审计](../audits/audits.md)。

<!-- END: auto-generated -->
