# 工具链
<!-- BEGIN: auto-generated -->

本页记录各 Runtime 的目标开发、构建、调试和打包工具。项目采用 Node.js 24 LTS、pnpm Workspace 与 TypeScript
作为主要开发基线；根 Workspace、Lockfile、TypeScript 配置和 ExtendScript v1 开发 CLI 已经落地。
`src/cli.ts` 提供 Create、Validate、Build、Execute 与 Package 命令；Execute 目前仅支持 Windows ExtendScript
文件，跨平台或 UXP Executor、Contract 和自动化 Host Test 尚未实现。

## 仓库级 Toolchain

| Tool | 职责 | Runtime 边界 |
| --- | --- | --- |
| Node.js 24 LTS | 执行 Create、Validate、Build、Execute、Package 与开发检查 | 只存在于开发和 CI 环境，不执行 UXP Package / Install |
| pnpm Workspace | 管理工作区、依赖、脚本和 Lockfile | 不进入任何 Photoshop Artifact |
| TypeScript | 编写 Node/UXP 源码；检查 ExtendScript JavaScript | UXP 可以产出 JavaScript；ExtendScript 必须 `noEmit` |
| Bundler | 生成自包含 `.jsx`、`.psjs` 或供 UDT 加载的 Plugin Runtime Files | 不生成 `.ccx`，不得跨 Runtime 合并源码 |

版本固定策略、目标配置文件和安装顺序见[全局环境配置](../../environments/developments/global-environment-configuration.md)。

## ExtendScript Toolchain

```mermaid
flowchart LR
    VS["VS Code"]
    Typings["extend_script/typings/*.d.ts"]
    Debugger["ExtendScript Debugger"]
    Source["extend_script/src: Native ES3 JSX / JSXINC"]
    Projection["Temporary JS Check Projection"]
    TypeCheck["TypeScript checkJs + noEmit"]
    ES3Guard["ES3 Policy Check"]
    Node["TypeScript CLI Builder"]
    Build["extend_script/build"]
    Package["TypeScript CLI Packager"]
    Dist["extend_script/dist"]
    Photoshop["Photoshop"]

    Typings --> VS
    Source --> VS
    Typings --> TypeCheck
    Source --> Projection --> TypeCheck
    VS --> Debugger --> Photoshop
    Source --> ES3Guard --> Node --> Build --> Package --> Dist
```

| Tool | 职责 |
| --- | --- |
| VS Code | 编辑 |
| `typings/*.d.ts` | 已实现的 ExtendScript Runtime 与 Photoshop 2020 常用 DOM 声明；只提供 IDE 和静态检查信息 |
| ExtendScript Debugger | Photoshop Host 调试；采用前需验证具体扩展和目标版本 |
| TypeScript | 以 `allowJs`、`checkJs`、`noEmit` 检查 `.jsx` 和 `.jsxinc` 的临时投影；不生成 ES3 |
| Node.js + pnpm | 已实现的 Create / Validate / Build / Execute / Package / Test |
| JSX | Photoshop 实际 Runtime Code |

`.d.ts` 不参与 Runtime Build。TypeScript 5.5 起 `target: ES3` 不再生效，因此 ExtendScript 构建不能依赖 `tsc`
降级语法；源码必须直接遵守 ES3 策略，再由根级 TypeScript CLI Builder 解析 `.jsxinc` 并生成自包含 `.jsx`。
最终 ExtendScript Package 不依赖：

```text
Node.js
pnpm
TypeScript
*.d.ts
src/
```

ExtendScript Build Tool 已实现 Discover Packages、Validate Structure、Validate Metadata、Validate ES3 Policy、
Resolve `.jsxinc`、Bundle JSX，以及在 `build/` 生成自包含 JSX 与 Sidecar Metadata。独立 Package 命令会
重新执行校验与构建，再把非 `example` 组事务式聚合为 `dist/extend_script.zip`。隔离的 Typings 配置与
编译型 Fixtures 已实现；原始源码的 TypeScript `checkJs` 临时投影与 Photoshop Host Test 仍待实现。

## UXP Script Toolchain

推荐开发栈：

```text
VS Code
TypeScript
Node.js 24 LTS
pnpm Workspace
UXP Developer Tool
```

UXP Script 的 Type Check、Bundle/Transform、`.psjs` 与 Metadata 组合流程以[开发](../development.md#uxp-script)为权威来源，本页不复制其 Build Pipeline 图。

TypeScript 与 Node.js 只属于开发和 Build Toolchain；最终 Runtime Artifact 是 `.psjs`。UXP Developer Tool 可用于 Adobe 文档所支持的脚本调试入口，但不应由此推导出第三方外部执行 API。

## UXP Plugin Toolchain

```mermaid
flowchart LR
    VS["VS Code"]
    TS["TypeScript"]
    Node["Node.js + pnpm"]
    Manifest["Adobe manifest.json"]
    Build["Development Build"]
    UDT["UDT Load / Debug"]

    VS --> TS
    TS --> Node --> Build
    Manifest --> Build
    Build --> UDT
```

仓库工具只生成并校验供 UDT 使用的开发输出。UXP Developer Tool 负责加载和调试；需要发布时，`.ccx` 也只能
由 UDT 创建，再由 Creative Cloud Desktop 安装。Package 与 Install 都不进入根级 TypeScript CLI。

Vite 不属于根 Workspace 基线。无具体 UI 框架和模块依赖时不引入；若某个 UXP Plugin 后续确有需要，Vite 只能
作为该 Package 的开发期 Bundler，输出静态 Runtime Files 给 UDT，而不是以 Dev Server 代替 Photoshop/UDT。

新 Plugin 的 Manifest v5 示例及版本约束以[配置](../../getting-started/configuration.md#adobe-manifest-v5)为权威来源。选择前必须核对目标 Photoshop/UXP Host 的完整支持版本与 Permissions/API 需求；不能把推荐值当成无条件最低基线。

## UXP Hybrid Toolchain

Hybrid 在 UXP Plugin Toolchain 上增加 Native C++ 编译和链接：

```text
UXP JavaScript / TypeScript
    +
Native C++
    ↓
Hybrid Build
    ↓
Plugin Runtime Files
    ↓
UXP Developer Tool Load / Debug
```

具体 C++ SDK、编译器、平台架构和签名要求必须在引入首个 Hybrid Package 时依据目标 Adobe SDK 固定；
当前文档不虚构尚未选定的版本。Hybrid 的 `.ccx` Package 与 CCD Install 同样不由仓库 CLI 实现。

## Adobe Package、Install 与执行工具不是 Build Tool

- Photoshop Automation/COM 的 `DoJavaScript` 或 `DoJavaScriptFile` 属于 ExtendScript Execute Channel。
- Photoshop、Action、拖放和 UDT Debug 是 Adobe 文档列出的 UXP Script Invocation/Debug Channel。
- UDT 的 Package 操作负责创建 `.ccx`；Creative Cloud Desktop 负责 Plugin Install/Management。
- 本项目只实现 UXP 开发输出与校验，不封装 UDT Package 或 Creative Cloud Desktop Install。

这些工具不得合并为一个含混的 `IPhotoshopExecutor`。

## 事实依据

- Node.js 24 当前处于 LTS；Node.js 官方建议生产应用采用 Active LTS 或 Maintenance LTS：[Node.js Releases](https://nodejs.org/en/about/previous-releases)。
- pnpm 原生支持 Monorepo，Workspace 根需要 `pnpm-workspace.yaml`：[pnpm Workspace](https://pnpm.io/workspaces)。
- TypeScript 的 `allowJs` 与 `checkJs` 可以检查 JavaScript，`noEmit` 用于禁止产生输出：[allowJs](https://www.typescriptlang.org/tsconfig/allowJs.html)、[checkJs](https://www.typescriptlang.org/tsconfig/checkJs.html)、[noEmit](https://www.typescriptlang.org/tsconfig/noEmit.html)。
- `target: ES3` 在 TypeScript 5.5 中已不再生效：[TypeScript 5.5](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-5.html#disabling-features-deprecated-in-typescript-50)。
- Adobe 的 UXP 示例展示了 TypeScript、webpack、`@types/photoshop` 和 `src/index.ts` 到 `dist/index.js` 的流程：`uxp-photoshop-plugin-samples@1928d832d9351627a319de6e341e3cfad0ef9ced:typescript-webpack-sample/README.md#L3-L33`。
- Adobe 将 UDT 定义为 Plugin 的 Load、Unload、Debug 与 `.ccx` 创建工具；非 React 的普通 JavaScript Plugin
  通常不需要额外高级工具：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/uxp-guide/uxp-misc/uxp-toolchain/index.md#L9-L27`。
- Adobe 的 Package 指南要求通过 UDT 创建 `.ccx`，双击 `.ccx` 后由 Creative Cloud 应用完成本地安装：
  `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/distribution/packaging-your-plugin/index.md#L4-L39`。
- Adobe 文档说明 ExtendScript 使用 ES3，而 UXP 使用支持 ES6 的 V8：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/uxp-for-you/uxp-for-extend_script-devs/index.md#L27-L36`。

<!-- END: auto-generated -->
