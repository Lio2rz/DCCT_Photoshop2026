# 关键术语
<!-- BEGIN: auto-generated -->

本页统一 README 中反复使用的设计术语。详细规则以链接的权威章节为准。

| 术语 | 含义 |
| --- | --- |
| Capability | 稳定描述“做什么”的业务能力，例如 `photoshop.document.create`。它独立于 Runtime。 |
| Runtime Implementation | 在特定 Photoshop Runtime 中实现 Capability 的代码与 Artifact。目标唯一键为 `(id, runtime.type)`。 |
| Automation Package | Framework 可发现、校验和管理的交付单元；分为 Script Package 与 Plugin Package。 |
| Script Package | 可进入脚本执行生命周期的 Package；目标类型包括 ExtendScript 与 UXP Script。 |
| Plugin Package | 必须先安装、再由 Photoshop 加载的 Package；目标类型包括 UXP Plugin 与 UXP Hybrid Plugin。 |
| Runtime Artifact | Photoshop 实际执行或加载的产物：`.jsx`、`.psjs` 或安装后的 Plugin。 |
| Distribution Artifact | 用于交付的产物；对 UXP Plugin / Hybrid Plugin 是 `.ccx`。 |
| Sidecar Metadata | 与 Runtime 或 Distribution Artifact 同级交付、供 Automation Framework 读取的 `package.metadata.json`。 |
| Physical Path | Package 在文件系统中的位置；它不是稳定 Package Identity。 |
| Compatibility | Metadata 或 Adobe Manifest 声明的可兼容 Host 范围。 |
| Tested Version | 实际执行过 Host Test 的 Photoshop 版本；不等同于 Compatibility。 |

## 生命周期术语

| 操作 | 定义 | 典型结果 |
| --- | --- | --- |
| Build | 将开发源码转换为 Runtime Files 或 Runtime Artifact。 | `.jsx`、`.psjs`、Plugin Runtime Files |
| Package | 将 Runtime Artifact 与发行 Metadata 组成 Package；Plugin Package 由 Adobe 工具创建。 | Script 目录或 `.ccx` |
| Install | 将 `.ccx` 注册为已安装 Plugin。 | Installed Plugin |
| Execute | 将 Script Artifact 交给受支持的脚本执行通道。 | Script Result |
| Load / Runtime | Photoshop 发现并加载已安装 Plugin，或在对应 Runtime 中运行 Script。 | Photoshop Runtime 行为 |

这些操作的完整边界和处理规则见[部署流程的“处理规则”](../deploy/deployment-process.md#处理规则)。

`DoJavaScript` / `DoJavaScriptFile` 属于 ExtendScript Script Execution；
仓库 `package extend_script` 只生成 Script Package 目录；UDT Package 与 Creative Cloud Desktop Install 属于
Adobe Plugin Lifecycle，不属于仓库 CLI。两者都不是 ExtendScript Script Execution。

更多定义见[项目架构](project-architecture.md)、[模块划分](../structures/module-division.md)、
[配置](../getting-started/configuration.md)和[部署](../deploy/deployment.md)。

<!-- END: auto-generated -->
