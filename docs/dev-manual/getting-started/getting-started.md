# 入门
<!-- BEGIN: auto-generated -->

本手册同时描述已实现的 ExtendScript v1 开发工具和仍处于设计阶段的 Automation Framework。
Create、Validate、Build、Execute、Package CLI 与 Metadata Schema 已实现；Execute 目前仅支持 Windows
ExtendScript 文件，Contract、跨平台或 UXP Executor 和自动化 Host Test 未实现。

## 项目处理的能力

项目计划统一组织、验证、构建、交付和管理四类 Photoshop Runtime：

| Runtime | 源码或运行时 | 交付 Artifact | 生命周期 |
| --- | --- | --- | --- |
| ExtendScript | ES3 兼容 JavaScript | `.jsx` + Sidecar | Build → Package → Execute |
| UXP Script | UXP / V8 JavaScript | `.psjs` | Build → Execute |
| UXP Plugin | JavaScript / TypeScript + UXP | `.ccx` | Build → Package → Install → Load |
| UXP Hybrid Plugin | UXP JavaScript / TypeScript + Native C++ | `.ccx` | Build → Package → Install → Load |

四类 Runtime 共享 Capability 身份、输入输出语义、错误码、Package Metadata、测试语义和文档，但不共享 Runtime 源码、Photoshop API 实现或编译链。

## 开始一项 Capability

开发工作应按以下顺序进行：

1. 定义稳定的 Capability ID，例如 `photoshop.document.create`。
2. 定义 Request、Result、Error Code 和功能语义。
3. 选择一个明确的 Runtime Implementation；不得因文件扩展名相近而跨 Runtime 复用实现。
4. 创建与 Runtime 对应的源码包和 `package.metadata.json`。
5. 按 Runtime 独立执行 Build、Package、Install 或 Execute。
6. 完成 Schema、Build、Contract 和 Photoshop Host 四层验证。
7. 仅从构建产物生成 `dist/`；不得直接编辑 `dist/`。

## 首次阅读顺序

- [系统要求](system-requirements.md)：确认 Photoshop、平台与目标 Runtime 基线。
- [配置](configuration.md)：读取完整的 Package Metadata 草案、字段定义和全部 JSON 示例。
- [工程基线](../development/engineering-baseline/engineering-baseline.md)：理解四类 Runtime 的共同边界。
- [工程骨架](../development/engineering-baseline/project-scaffold.md)：查看完整目标目录和 Artifact 结构。
- [工具链](../development/engineering-baseline/toolchain.md)：选择与 Runtime 对应的开发、调试和打包工具。
- [代码规则](../code-guidelines/code-guidelines.md)：落实源码隔离、ES3、非交互和自包含产物约束。
- [术语表](../glossaries/terminology.md)：统一 Capability、Package、Runtime 和生命周期术语。

## 重要边界

Build、Package、Install、Execute 与 Load/Runtime 的权威定义及处理规则见[部署流程](../deploy/deployment-process.md#处理规则)。`.jsx`、`.psjs` 与 `.ccx` 的发行职责见[离线发行模型](../deploy/offline-distribution-model.md)。

执行 ExtendScript 文件时必须区分 `DoJavaScript`（脚本文本）和 `DoJavaScriptFile`（脚本文件）；UDT 负责
`.ccx` Package，Creative Cloud Desktop 负责插件安装与管理，二者都不负责执行 Plugin Command。

在 Adobe 尚未公开稳定、受支持的第三方外部 `.psjs` 直接调用机制前，不得把 `.psjs` 透明替换到 ExtendScript 执行路径，也不得提供猜测性的 `IUxpScriptExecutor` 实现。

## 当前阶段的验收方式

Create、Validate、Build、Execute 与 Package 由自动测试覆盖，但自动测试使用注入的 Process Adapter，不启动 Photoshop。
任何 Runtime Compatibility 结论仍必须记录目标 Photoshop 版本并由真实 Photoshop Host Test 证明。

<!-- END: auto-generated -->
