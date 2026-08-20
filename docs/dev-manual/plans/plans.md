# 计划
<!-- BEGIN: auto-generated -->

当前 README 定义了项目目标、目标架构、目标工程骨架和迁移原则，但没有给出可执行的项目计划。
目前不存在经确认的里程碑、时间表或完成状态；文档中的目录、接口、流水线和阶段顺序都不能作为进度证据。

## 开发目标

1. 为 Photoshop 自动化能力建立统一的目录和 Package 规范。
2. 为外部程序提供稳定的 Capability ID 和 Package Metadata。
3. 区分 ExtendScript、UXP Script、UXP Plugin 和 UXP Hybrid Plugin。
4. 区分 Build、Package、Install、Execute 与 Load / Runtime。
5. 保持 ExtendScript 自动化能力稳定，并为未来 UXP 实现保留 Contract 边界。
6. 隔离 ExtendScript 与 UXP Runtime 源码和构建流水线。
7. 区分项目 Metadata、npm `package.json` 和 Adobe `manifest.json`。
8. 使最终 Artifact 能被外部 Automation Framework 发现、校验和管理。

## 阶段入口

README 给出的依赖关系可以组织为以下开发入口，但没有为它们规定日期或完成顺序：

| 方向 | 目标入口 |
| --- | --- |
| Contract 与 Metadata | 定义 Capability、请求、结果、错误和 Package Metadata，并解决草案中未闭合的字段语义 |
| 工程基线 | 建立 Runtime Boundary、目标目录和独立工具链 |
| ExtendScript | 保持 ES3、Self-contained Build 与受支持的外部执行路径 |
| UXP Script | 建立 `.psjs` Build 与 Photoshop 支持入口的验证路径 |
| UXP Plugin / Hybrid | 建立 Manifest、Build、`.ccx` Package、Install 与 Load 边界 |
| 验证与测试 | 执行 Schema、Build、Contract 与 Photoshop Host Test |
| 交付 | 校验最终 Artifact、Sidecar Metadata 与安装或执行生命周期 |

阶段的工程说明分别见[开发](../development/development.md)、[工程基线](../development/engineering-baseline/engineering-baseline.md)、
[测试](../tests/tests.md)和[部署](../deploy/deployment.md)。

## 缺失的计划要素

README 没有提供以下项目管理信息，不能由文档生成过程推断：

- 里程碑、发布日期和迭代周期
- 工作项优先级、依赖关系与负责人
- 资源、预算和外部协调安排
- 风险登记、缓解措施和升级路径
- 各阶段可验证的验收标准与退出条件
- 当前完成百分比、阻塞项和变更记录

补齐这些要素前，本页只能作为开发方向概述，不能作为排期或状态报告。

## 跨主题参考

以下内容是架构或实践规范，不属于计划子文档：

- [骨架设计](../structures/skeleton-design.md)
- [骨架实现计划](../development/engineering-baseline/skeleton-implementation-plan.md)
- [ExtendScript 到 UXP 的迁移](../best-practices/development-practices/extend_script-to-uxp-migration.md)

<!-- END: auto-generated -->
