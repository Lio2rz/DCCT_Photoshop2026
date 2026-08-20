# 开发手册
<!-- BEGIN: auto-generated -->

本手册整理 Adobe Photoshop 自动化项目的目标架构、工程边界和交付约定。内容以历史 README 的逐项审阅结果和后续已确认技术决策为基础；根 `README.md` 现作为项目综述。Adobe 平台事实只有在获得可追溯资料支持后才作为技术基线使用。

> 当前仓库处于设计阶段。手册中的目录、接口、构建流程和部署流程均为目标设计，不表示相应代码、Schema、工具或公共 API 已经实现。

## 项目定位

项目面向四类彼此独立的 Photoshop Runtime / Extensibility 模型：

| 模型 | Runtime Artifact | 主要生命周期 |
| --- | --- | --- |
| ExtendScript | `.jsx` | 构建后由 Photoshop Automation / COM 执行 |
| UXP Script | `.psjs` | 构建后由 Photoshop 支持的脚本入口运行 |
| UXP Plugin | `.ccx` | 打包、安装，再由 Photoshop 加载 |
| UXP Hybrid Plugin | `.ccx` | 打包并安装 UXP 与 Native C++ 组成的插件 |

仓库采用目标原则：

> **Monorepo + Runtime Boundary + Unified Package Metadata**

Capability、Package Metadata、协议和测试语义在仓库级统一；不同 Runtime 的源码、构建、执行与安装生命周期保持隔离。

开发与构建环境统一采用 Node.js 24 LTS、pnpm Workspace 与 TypeScript。`src/`、`extend_script/`、`uxp/` 保持为仓库根级目录；ExtendScript Runtime 源码位于 `extend_script/src/`，类型声明位于 `extend_script/typings/*.d.ts`，UXP 源码位于 `uxp/` 各子项目自己的 `src/`。所有源码和开发工具都不进入最终交付物。

## 阅读入口

- [介绍](introduction/introduction.md)：项目解决的问题及 Runtime 范围。
- [概述](overviews/overview.md)：设计目标与事实边界。
- [项目架构](overviews/project-architecture.md)：Capability、Package 与 Runtime 的关系。
- [开发环境](environments/developments/developments.md)：Node.js、pnpm、TypeScript 与 ExtendScript Typings 基线。
- [架构](structures/project-structure.md)：目标分层和依赖方向。
- [目录结构](structures/directory-structure.md)：完整目标仓库树。
- [模块划分](structures/module-division.md)：Package 模型及目标接口职责。
- [UML 图](structures/uml-diagrams.md)：图示索引和唯一权威位置。
- [计划](plans/plans.md)：项目开发计划入口与当前规划缺口。
- [审计](audits/audits.md)：README 内容的逐项结论、修订和去向。

完整目录由 [SUMMARY.md](SUMMARY.md) 定义。

## 文档约束

- `README.md` 是项目综述和已确认技术选型的入口，不由文档树同步脚本自动生成。
- `SUMMARY.md` 是开发手册标题与路径的唯一事实来源。
- 项目内部尚未落地的内容统一使用“目标”“计划”“拟议”等措辞。
- Adobe 技术结论应能追溯到[参考资料](appendices/references/references.md)。

<!-- END: auto-generated -->
