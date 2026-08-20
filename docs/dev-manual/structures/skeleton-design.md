# 骨架设计
<!-- BEGIN: auto-generated -->

工程骨架采用以下目标组合：

> **Monorepo + Runtime Boundary + Unified Package Metadata**

开发技术基线是 Node.js 24 LTS、pnpm Workspace 与 TypeScript。`src/`、`extend_script/` 与 `uxp/` 保持为仓库根级目录；各 Runtime 的源码和 `dist/` 位置以[目录结构](directory-structure.md)为唯一依据。

## 设计决定

### 仓库级共享

仓库统一管理：

- Capability ID 与功能语义
- Package Metadata 草案
- Request / Result Contract
- Error Code
- 测试语义与行为用例
- 开发文档

### Runtime 级隔离

ExtendScript、UXP Script、UXP Plugin 与 UXP Hybrid Plugin 分别维护源码、工具链、构建输出和生命周期。
迁移可以共享 Contract，但不直接共享 Photoshop DOM Implementation、File API、Runtime Globals、Module System、
Async Model、UI Code 或 Execution Mechanism。

### Package 级交付

- Script Package 由 Runtime Artifact 与 `package.metadata.json` 组成。
- Plugin Source 同时需要项目 Metadata、Adobe `manifest.json` 和 pnpm / TypeScript 工具链配置。
- Plugin Distribution 由 `.ccx` 与供 Automation Framework 读取的 Sidecar Metadata 组成。
- Loader 读取 Metadata 中明确声明的身份和入口，不通过目录名推导。

### 生命周期隔离

- `.jsx` 与 `.psjs` 属于 Script Execution Artifact。
- `.ccx` 属于 Plugin Installation Artifact。
- Build、Package、Install、Execute 和 Load / Runtime 保持独立。
- `DoJavaScript` / `DoJavaScriptFile` 只属于 ExtendScript Script Execution。
- UDT Package 与 Creative Cloud Desktop Install 只属于 Adobe Plugin Lifecycle，不属于仓库 CLI。

## 权威设计视图

- 完整目标树：[目录结构](directory-structure.md)
- Package 与接口边界：[模块划分](module-division.md)
- 总体依赖方向：[架构](project-structure.md)
- 生命周期：[部署图](uml/deployment-diagram.md)
- Metadata 草案：[配置](../getting-started/configuration.md)

上述内容都是目标设计。骨架实现前不得把目录、Schema、工具或接口描述成当前能力。

<!-- END: auto-generated -->
