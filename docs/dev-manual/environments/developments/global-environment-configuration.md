# 全局环境配置
<!-- BEGIN: auto-generated -->

本页规定 Monorepo 的全局配置职责。根 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml` 与
`tsconfig.base.json` 已创建；ExtendScript 专属 Typings 检查配置也已落地。UXP Runtime 专属配置与源码仍是
目标设计。后续实现必须保持根级 `src/`、`extend_script/`、`uxp/` 及各 Runtime-local `dist/` 的结构定位。

## 全局配置文件

| 文件 | 必须承担的职责 | 不得承担的职责 |
| --- | --- | --- |
| `package.json` | 私有包、版本、依赖和 Workspace 配置检查 | 不声明未实现的命令或 Runtime Compatibility |
| `pnpm-workspace.yaml` | 声明根 CLI 与需要依赖管理的 UXP Workspace 范围 | 不把 `dist/` 或交付包纳入 Workspace |
| `pnpm-lock.yaml` | 固定完整开发依赖解析 | 不复制进 Photoshop Artifact |
| `tsconfig.base.json` | 提供 Node、UXP Script 与 ExtendScript 静态检查的共享基线 | 不作为 ExtendScript ES3 能力声明或直接生成 `.jsx` |
| `tsconfig.extendscript.json` | 隔离检查 Ambient Declarations 与编译型 Fixtures | 不直接检查含预处理指令的原始 `.jsx` / `.jsxinc` |
| `uxp/plugins/<plugin_name>/tsconfig.json` | 为各 UXP Plugin 定义类型、模块和构建边界 | 不与 ExtendScript 共享 Runtime 配置 |

`package.json` 将 Node.js 范围约束到 24 LTS，并固定 pnpm 11.22.0、TypeScript 7.0.2 与 Node 24 类型定义。
升级必须同步更新声明与 Lockfile；在构建器、Runtime Package 和 CI 落地后，还必须重新验证这些消费者。

Vite 不属于根 Workspace 基线。只有具体 UXP Plugin 的 UI 或模块依赖需要 Bundler 时，才在该 Package 内单独选型；
其输出只供 UDT 开发期 Load / Debug，不能把 Vite Dev Server、`.ccx` Package 或 CCD Install 纳入根级 CLI。

## ExtendScript Typings 规则

`extend_script/typings/*.d.ts` 是项目维护的 Ambient Declaration 集合。当前已实现 `extend_script.d.ts` 与
`photoshop.d.ts`：前者覆盖选定的 ExtendScript Runtime 核心，后者以 Adobe Photoshop 2020 JavaScript
Scripting Reference 为常用 DOM 声明基线。Request/Result Contract 尚未实现，因此不提供虚构的 Contract
声明。增加其他声明文件前应先更新[目录结构](../../structures/directory-structure.md)。所有声明必须遵循以下规则：

- 只描述实际要使用且有 Adobe 资料或 Host Test 依据的 API。
- Adobe API 声明保留来源和适用 Photoshop 版本；项目 Contract 明确标记为项目定义。
- 声明文件只能改善编辑器提示和类型检查，不能证明 Runtime 支持。
- 不在 `.d.ts` 中加入 Polyfill、可执行初始化逻辑或构建副作用。
- 不将 `.d.ts` 拼接到 `.jsx`、复制到 `dist/` 或列为 Runtime 依赖。

首版明确不声明 ScriptUI、BridgeTalk、Socket、ExternalObject、E4X、UXP、Web DOM 或 Node.js API。
Photoshop 2020 是资料版本，不是项目统一最低版本；每个 Capability 的兼容范围仍由 Metadata 与 Host Test 决定。
专属配置使用 `lib: ["ES5"]` 约束可见标准库，但 TypeScript 7.0.2 已不接受 `target: ES5`；配置始终
`noEmit` 并继承根 Target，因此两者都不得解释为 ExtendScript 的 ECMAScript 版本声明。

`.jsxinc` 不是 TypeScript 的标准 JavaScript 扩展名。目标 Builder 必须在可清理的临时目录生成检查投影，或在 Include Resolution 后检查合并结果；不能为了迎合检查器而改变 `extend_script/src/` 的源码扩展名和目录语义。

## 配置隔离

- Node 工具、ExtendScript Check、UXP Script、UXP Plugin 与 Hybrid JS 层使用独立 TypeScript 配置入口。
- 类型可见性按 Runtime 收窄；Node 类型不得泄漏到 Photoshop Runtime Source。
- UXP 的 `@types/photoshop` 不得用于伪装 ExtendScript DOM，ExtendScript 声明也不得用于 UXP。
- 构建缓存和临时检查投影写入 Runtime 自己的可清理 Build/Staging 位置；不得污染 `extend_script/src/`、`uxp/**/src/` 或根 `src/`。
- 不依赖未声明的全局环境变量。未来若引入配置项，必须同时记录名称、用途、默认值、敏感性和适用环境。

## 安装与 CI 约束

配置落地后，本地首次安装可以按项目固定版本执行 pnpm；CI 和可复现验证使用 `pnpm install --frozen-lockfile`。任何 Lockfile 差异、未声明依赖、Build 后工作树污染或源码、声明文件泄漏到任一 `dist/` 都应使验证失败。

官方依据：[pnpm Workspace](https://pnpm.io/workspaces)、[pnpm install](https://pnpm.io/cli/install)、[TypeScript allowJs](https://www.typescriptlang.org/tsconfig/allowJs.html)、[TypeScript checkJs](https://www.typescriptlang.org/tsconfig/checkJs.html)、[TypeScript noEmit](https://www.typescriptlang.org/tsconfig/noEmit.html)。

<!-- END: auto-generated -->
