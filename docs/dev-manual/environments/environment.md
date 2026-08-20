# 环境
<!-- BEGIN: auto-generated -->

本项目把开发、测试与生产环境分开定义。这里的“生产环境”是 Photoshop Artifact 的最终使用环境，
不是运行 Node.js 服务的服务器。当前仓库已落地 Node.js、pnpm 与 TypeScript 的 Workspace 配置基线；
仓库级 CLI、Runtime Package 和相关流水线仍处于目标设计阶段。

## 环境分层

| 环境 | 目的 | 可以包含 | 不得作为结论 |
| --- | --- | --- | --- |
| [开发环境](developments/developments.md) | 编辑、类型检查、构建和调试 | Node.js 24 LTS、pnpm、TypeScript、VS Code、Adobe 开发工具 | 编辑器无错误不等于 Photoshop 兼容 |
| [测试环境](testing-environment.md) | 验证 Schema、Build、Contract 与真实 Host 行为 | 静态检查器、干净构建环境、明确版本的 Photoshop | 单次本机成功不等于完整兼容范围 |
| [生产环境](production-environment.md) | 安装、加载或执行最终 Artifact | Photoshop、必要的 Adobe 安装/执行通道、交付文件 | 不包含 `src/`、Node.js、pnpm、TypeScript 或 `.d.ts` |

## 技术选择

- 仓库级开发与构建工具统一采用 Node.js 24 LTS。
- Monorepo 依赖和脚本统一由 pnpm Workspace 管理。
- UXP 源码和 Node 工具使用 TypeScript。
- ExtendScript 源码保持原生 ES3 `.jsx` / `.jsxinc`；`extend_script/typings/*.d.ts` 只参与开发期类型信息和静态检查，不生成 Runtime Code。
- Node.js、pnpm 与 TypeScript 是主要开发基线；后续仓库级 Build、Validate 与开发检查统一由
  `src/cli.ts` TypeScript CLI 提供，不设置 Runtime-local Python 工具入口。
- UXP `.ccx` Package 由 UDT 执行，Install 由 Creative Cloud Desktop 执行；仓库 CLI 只处理开发期输出与校验。

## 源码与产物边界

`src/`、`extend_script/` 与 `uxp/` 的根级定位是工程不变量。ExtendScript、UXP Script、UXP Plugin 和 Hybrid Plugin 分别使用[目录结构](../structures/directory-structure.md)规定的 `src/`、`build/` 与 `dist/`；不得把 Runtime 目录移入根 `src/`，也不得新增根级 `dist/`。交付过程不得携带任何源码目录、测试、Lockfile、TypeScript 配置、构建工具或声明文件。

完整目录见[目录结构](../structures/directory-structure.md)，版本与 Host 前提见[系统要求](../getting-started/system-requirements.md)，工具职责见[工具链](../development/engineering-baseline/toolchain.md)。

<!-- END: auto-generated -->
