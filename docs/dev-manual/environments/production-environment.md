# 生产环境
<!-- BEGIN: auto-generated -->

本项目的生产环境是最终用户安装、加载或执行 Photoshop Artifact 的 Host 环境。它不运行仓库开发工具链，也不接收完整源码树。当前尚无已发布 Artifact 或经过验证的生产兼容矩阵。

## 生产输入

| Runtime | 生产输入 | 不属于生产输入 |
| --- | --- | --- |
| ExtendScript | `extend_script/dist/extend_script.zip` 中按 `<group>/<package>/` 组织的 `.jsx` 与 Metadata | `extend_script/src/`、`extend_script/typings/*.d.ts`、构建器、`example` 组 |
| UXP Script | `.psjs` 与外置 `package.metadata.json` | `.ts`、TypeScript 配置、Bundler 配置 |
| UXP Plugin | `.ccx` 与项目 Sidecar `package.metadata.json` | Plugin `src/`、测试、Node Modules、UDT 项目配置 |
| UXP Hybrid Plugin | `.ccx` 与项目 Sidecar `package.metadata.json` | UXP/Native 源码、编译器和 SDK 工作区 |

权威 Artifact 结构见[离线分发模型](../deploy/offline-distribution-model.md)。`runtime.manifest` 只用于源码/构建期定位插件源包内的 Adobe Manifest，不能假定在 `.ccx` Sidecar 目录中仍可解析。

## 环境边界

- 生产交付物不得包含根 `src/`、任何 Runtime 的 `src/`、开发工具、测试、Lockfile、TypeScript 配置、`.d.ts`、Node.js、pnpm 或 TypeScript。
- ExtendScript 与 UXP Script 不需要 Plugin 安装阶段；UXP Plugin 与 Hybrid Plugin 的安装成功不等于命令已执行。
- 生产 Host 版本必须满足 Package 和 Adobe Manifest 的兼容声明，并落在实际验证矩阵内。
- Node.js 24 LTS 是 Build Environment 要求，不是最终用户运行 Photoshop Artifact 的前置条件。

## 发布门槛

进入生产分发前必须从固定 Lockfile 完成干净构建，验证 Artifact Layout、Metadata、Contract 和 Host Matrix，并为最终文件记录版本与完整性信息。任何只能依赖源码相对路径、开发机全局包或未提交配置才能运行的结果都不得发布。

Build、Package、Install 与 Execute 的边界见[部署流程](../deploy/deployment-process.md)，完整目录不变量见[目录结构](../structures/directory-structure.md)。

<!-- END: auto-generated -->
