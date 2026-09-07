# Adobe Photoshop Automation

> 项目状态：ExtendScript 开发工具已进入实现阶段。当前已提供 Metadata Schema、开发期 Typings 与创建、验证、
> 构建、执行、打包 CLI；Execute 仅支持 Windows Photoshop Automation/COM，Contract 和 Host Test 仍未实现。

Adobe Photoshop Automation 用于统一组织、描述、验证、构建、交付和管理 Adobe Photoshop 自动化能力。项目以 Capability 作为稳定业务身份，以 Package 作为发现与交付单元，并为不同 Photoshop Runtime 保持清晰的实现边界。

## 项目目标

- 使用稳定的 Capability ID 表示“做什么”，避免以物理目录或 Runtime 类型作为业务身份。
- 使用统一的 Package Metadata 草案描述版本、入口、兼容性、显示文本和发行信息。
- 在同一能力契约下支持 ExtendScript、UXP Script、UXP Plugin 与 UXP Hybrid Plugin。
- 明确区分 Build、Package、Install、Execute 与 Load / Runtime。
- 隔离不同 Runtime 的源码、工具链、执行方式和安装生命周期。
- 支持可审计、可验证的离线 Artifact 与分发流程。
- 迁移时复用 Capability Contract，不直接复用不兼容的 Runtime Code。

## Runtime 范围

| Runtime | 主要 Artifact | 定位 |
| --- | --- | --- |
| ExtendScript | `.jsx` | 面向 Photoshop 传统脚本运行时，遵循 ES3 与同步执行边界 |
| UXP Script | `.psjs` | 面向 Photoshop UXP 脚本运行时，使用现代 JavaScript 与异步模型 |
| UXP Plugin | `.ccx` | 具有 Adobe Manifest、安装阶段和插件生命周期的 UXP 扩展 |
| UXP Hybrid Plugin | `.ccx` | 在 UXP Plugin 生命周期内组合 JavaScript 与原生组件 |

四类 Runtime 可以实现同一个 Capability Contract，但不共享 Runtime 源码。Runtime Resolution 必须依据 Host Version、Runtime Availability 和 Package Compatibility 显式选择实现，不进行透明的 ExtendScript → UXP Script 自动切换。

## 开发技术选型

项目统一采用 **Node.js 24 LTS + pnpm Workspace + TypeScript** 作为开发与构建环境。
根 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml` 与 `tsconfig.base.json` 已建立私有 Workspace 基线，
并固定 pnpm 与 TypeScript 版本。仓库级工具由 `src/cli.ts` 提供 TypeScript CLI，当前实现
`create`、`validate`、`build`、`execute` 与 `package` 五个 ExtendScript 子命令。

源码位置保持不变：

- `src/`、`extend_script/` 与 `uxp/` 均保持为仓库根级目录；不得把 `extend_script/` 或 `uxp/` 移入 `src/`。
- `src/` 是根级 TypeScript CLI：`cli.ts` 与 `commands/*.ts` 是封装入口，`extendscript/*` 承载独立业务模块，
  `utils/*` 只提供通用基础设施。
- `extend_script/src/` 承载 ES3 兼容的 `.jsx` / `.jsxinc` 源码；`extend_script/typings/*.d.ts` 只参与
  编辑器提示和静态检查，不生成 Runtime Code，也不复制到 Artifact。构建后的 JSX、Metadata 与可选
  `rule.json` 写入
  `extend_script/build/<group>/<package>/`，非 `example` 组统一打包为 `extend_script/dist/extend_script.zip`。
- `uxp/` 承载 UXP Script、UXP Plugin 与按需创建的 Hybrid Plugin；Script 源码与输出分别位于
  `uxp/scripts/src/` 和 `uxp/scripts/dist/`。Plugin 与 Hybrid 的 Node 工具只生成供 UDT 加载的开发输出；
  `.ccx` Package 由 UDT 创建，安装由 Creative Cloud Desktop 执行，不进入根级 CLI。

ExtendScript Runtime 仍是 ES3 环境。当前 TypeScript 配置以 `noEmit` 检查 Typings 与编译型 Fixtures；原始
`.jsx` / `.jsxinc` 的检查需要后续生成临时投影，不能使用 TypeScript 编译器直接生成 ES3。UXP 源码则由
TypeScript 与 Bundler 生成对应 Runtime Files。完整要求见[开发环境](docs/dev-manual/environments/developments/developments.md)与[工具链](docs/dev-manual/development/engineering-baseline/toolchain.md)。

## ExtendScript 快速开始

安装依赖并构建示例 Package：

```powershell
pnpm install --frozen-lockfile
pnpm cli build extend_script --path example/hello_world
```

在 Windows Photoshop 中执行已构建的自包含 JSX：

```powershell
pnpm cli execute extend_script --path example/hello_world
```

也可以直接执行可信的 `.jsx` 文件。`--file` 支持绝对路径和仓库根目录相对路径，但会绕过 Package Metadata、
构建一致性和 Host 兼容范围检查：

```powershell
pnpm cli execute extend_script --file extend_script/build/example/hello_world/hello_world.jsx
```

`build` 与 `execute` 始终是两个独立操作；Package 选择器不会隐式重新构建。执行器使用系统自带的 Windows
PowerShell 连接或启动默认注册的 `Photoshop.Application` COM Host，再通过 `DoJavaScriptFile` 执行文件。
交互式 JSX 会让 CLI 等待，直到用户关闭 Photoshop 中的对话框。完整流程和错误处理见[快速开始](docs/dev-manual/getting-started/quick-start.md)。

Rule Package 的 JSX 只采集 `actual/evidence`，Node Checker 根据构建后的 `rule.json` 生成最终结果。运行单项或
全部非 `example` 规则：

```powershell
pnpm cli check extend_script --path qa/ext_is_lowercase --json
pnpm cli check extend_script --request request.json --json
```

`check` 要求 Build 为最新状态；有参数时将规范化 JSON 注入已构建 JSX，并通过 COM `DoJavaScript` 执行。
任一 `fail/error` 返回退出码 1，只有 `pass/skip` 返回 0，参数用法错误返回 2。

<!-- BEGIN: auto-generated -->
## ExtendScript 构建与打包

安装依赖后，在仓库根目录运行以下命令；校验、构建与打包均不需要启动 Photoshop：

| 命令 | 用途与产物 |
| --- | --- |
| `pnpm validate:extendscript` | 校验全部源码 Package，不写入构建产物 |
| `pnpm build:extendscript` | 全量构建到 `extend_script/build/<group>/<package>/` |
| `pnpm package:extendscript` | 生成发行归档 `extend_script/dist/extend_script.zip` |

Build 输出自包含 JSX、`package.metadata.json`，以及规则包的 `rule.json`。Package 会自动重新全量校验和构建，
再将顶层非 `example` 组聚合为一个 ZIP；不需要先手动运行 Build，也不接受 `--id` 或 `--path`。
示例包参与校验和构建，但不会进入发行 ZIP。构建和打包都不会自动执行脚本或安装插件。

首次操作见[快速开始](docs/dev-manual/getting-started/quick-start.md#全量构建与打包)，
选择器、产物结构与失败处理见[部署](docs/dev-manual/deploy/deployment.md)。
<!-- END: auto-generated -->

## 核心模型

- **Capability**：稳定的业务能力，例如创建文档、保存文档或导出图像。
- **Package**：包含 Metadata、Runtime Files 和可选 Adobe Manifest 的发现与交付单元。
- **Runtime Implementation**：Capability 在某一种 Photoshop Runtime 下的具体实现。
- **Artifact**：构建或打包产生的最终交付物，例如 `.jsx`、`.psjs` 或 `.ccx`。
- **Contract**：跨 Runtime 保持稳定的参数、结果、错误和非交互语义。

依赖方向保持为 Capability Contract → Package Metadata / Contract → Runtime Implementation。Adobe `manifest.json` 是 Plugin Runtime 的正式配置来源；项目自定义 Metadata 不取代 Adobe Manifest。

## 生命周期边界

`Build`、`Package`、`Install`、`Execute` 与 `Load / Runtime` 是不同的领域操作：

- ExtendScript 和 UXP Script 生成可执行脚本 Artifact，不经过 Plugin 安装生命周期。
- UXP Plugin 与 UXP Hybrid Plugin 由 UDT 生成 `.ccx`，再由 Creative Cloud Desktop 安装；
  这两个操作都不由仓库级 TypeScript CLI 实现，安装成功也不等于命令已经执行。
- `DoJavaScript` 接收脚本文本；`DoJavaScriptFile` 接收脚本文件路径。
- 本项目审阅的 Adobe 公开资料中未检索到面向外部进程、与 ExtendScript Automation 等价的任意 `.psjs` 调用接口。

详细执行、安装和证据边界见[部署](docs/dev-manual/deploy/deployment.md)与[技术难点](docs/dev-manual/technical-challenges/technical-challenges.md)。

## 当前状态

仓库目前处于 ExtendScript 开发工具实现阶段：

- 已完成根 README 的逐项事实审阅和开发手册主题化重建。
- 已建立目标架构、Metadata 草案、Runtime Boundary、部署与测试策略，以及可复现的私有 pnpm / TypeScript Workspace 基线。
- 已实现 ExtendScript v1 Metadata Schema，以及分层的 Create、Validate、Build、Execute、Package TypeScript CLI 和自动测试。
- 已实现 ExtendScript Runtime 与 Photoshop 2020 常用 DOM 的开发期 Ambient Declarations；它们不构成 Host 兼容性证明。
- `build` 在 `extend_script/build/` 生成自包含 JSX 与 Sidecar Metadata；`package` 自动重新验证和构建，
  再把非 `example` 组聚合为 `extend_script/dist/extend_script.zip`。
- 已实现 Windows ExtendScript 文件执行通道；尚未实现 Request/Result Schema、Catalog、Resolver、跨平台或 UXP
  Executor、Photoshop Runtime 源码和自动化 Host Test。
- 尚未定义负责人、里程碑、优先级、时间表和完成标准；相关缺口见[项目开发计划](docs/dev-manual/plans/plans.md)。

## 文档入口

- [开发手册](docs/dev-manual/index.md)
- [开发手册目录](docs/dev-manual/SUMMARY.md)
- [项目介绍](docs/dev-manual/introduction/introduction.md)
- [项目架构](docs/dev-manual/overviews/project-architecture.md)
- [配置与 Package Metadata 草案](docs/dev-manual/getting-started/configuration.md)
- [快速开始](docs/dev-manual/getting-started/quick-start.md)
- [开发环境](docs/dev-manual/environments/developments/developments.md)
- [工程基线](docs/dev-manual/development/engineering-baseline/engineering-baseline.md)
- [测试策略](docs/dev-manual/tests/tests.md)
- [部署与 Artifact](docs/dev-manual/deploy/deployment.md)
- [ExtendScript 到 UXP 的迁移](docs/dev-manual/best-practices/development-practices/extendscript-to-uxp-migration.md)
- [重构前 README 逐字审计记录](docs/dev-manual/audits/audits-000001-2026-08-20-readme.md)

## 仓库结构

```text
.
├─ README.md
├─ COPYRIGHT
├─ src/                         # 已实现的根级 TypeScript 开发 CLI
├─ extend_script/               # ExtendScript 源码、构建与发行目录
│  ├─ src/
│  ├─ typings/                  # 已实现的 ExtendScript / Photoshop 2020 开发期声明
│  ├─ build/                    # <group>/<package>/ 下的 JSX 与 Metadata
│  └─ dist/                     # 非 example 组聚合为 extend_script.zip
├─ uxp/                         # UXP Runtime 目标目录
│  ├─ scripts/
│  ├─ plugins/
│  └─ hybrid/
└─ docs/
   ├─ dev-manual/
   │  ├─ SUMMARY.md
   │  └─ ...
   └─ user-manual/
      └─ SUMMARY.md
```

当前实现状态、完整目标源码、Schema、工具和 Runtime 输出位置以
[目录结构](docs/dev-manual/structures/directory-structure.md)与
[工具链](docs/dev-manual/development/engineering-baseline/toolchain.md)为准。

## 设计原则

完整的 25 条设计原则见[最佳实践](docs/dev-manual/best-practices/best-practices.md)。项目实现应始终遵守以下核心约束：

1. Capability 身份独立于 Runtime 和物理路径。
2. Package Metadata、Adobe Manifest 与 npm Metadata 各自承担不同职责。
3. 不混合不同 Runtime 的源码和构建流水线。
4. 不把 Build、Install 与 Execute 合并成单一操作。
5. 不把目标接口、目录或工具描述成已经实现的公共能力。
6. 所有 Adobe 平台事实必须保留可追溯证据。

版权信息见 [COPYRIGHT](COPYRIGHT)。
