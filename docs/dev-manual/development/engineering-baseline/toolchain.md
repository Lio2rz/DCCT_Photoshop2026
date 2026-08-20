# 工具链
<!-- BEGIN: auto-generated -->

本页记录各 Runtime 的目标开发、构建、调试和打包工具。项目选择 Node.js 24 LTS、pnpm Workspace 与 TypeScript 作为主要开发基线。权威目录树仍保留 `.py` 工具入口名称，本页不擅自改名；其实现职责与 Node 工具链的衔接必须在落地前单独确认。除 Adobe 工具的既有能力外，根 `package.json`、Workspace、TypeScript 配置、Builder 和 Validator 尚未在仓库中实现。

## 仓库级 Toolchain

| Tool | 职责 | Runtime 边界 |
| --- | --- | --- |
| Node.js 24 LTS | 执行 Build、Validate、Test 与 Package 工具 | 只存在于开发和 CI 环境 |
| pnpm Workspace | 管理工作区、依赖、脚本和 Lockfile | 不进入任何 Photoshop Artifact |
| TypeScript | 编写 Node/UXP 源码；检查 ExtendScript JavaScript | UXP 可以产出 JavaScript；ExtendScript 必须 `noEmit` |
| Bundler | 分别生成自包含 `.jsx`、`.psjs` 或 Plugin Runtime Files | 不得跨 Runtime 合并源码 |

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
    Node["Node Builder"]
    Dist["extend_script/dist"]
    Photoshop["Photoshop"]

    Typings --> VS
    Source --> VS
    Typings --> TypeCheck
    Source --> Projection --> TypeCheck
    VS --> Debugger --> Photoshop
    Source --> ES3Guard --> Node --> Dist
```

| Tool | 职责 |
| --- | --- |
| VS Code | 编辑 |
| `typings/*.d.ts` | 项目维护的 ExtendScript、Photoshop DOM 与契约声明；只提供 IDE 和静态检查信息 |
| ExtendScript Debugger | Photoshop Host 调试；采用前需验证具体扩展和目标版本 |
| TypeScript | 以 `allowJs`、`checkJs`、`noEmit` 检查 `.jsx` 和 `.jsxinc` 的临时投影；不生成 ES3 |
| Node.js + pnpm | 规划中的 Build / Validate / Package / Test |
| JSX | Photoshop 实际 Runtime Code |

`.d.ts` 不参与 Runtime Build。TypeScript 5.5 起 `target: ES3` 不再生效，因此 ExtendScript 构建不能依赖 `tsc` 降级语法；源码必须直接遵守 ES3 策略，再由 Node Builder 解析 `.jsxinc` 并生成自包含 `.jsx`。最终 ExtendScript Package 不依赖：

```text
Node.js
pnpm
TypeScript
*.d.ts
src/
```

ExtendScript Build Tool 的目标步骤是 Discover Packages、Validate Structure、Validate Metadata、Validate ES3 Policy、Resolve `.jsxinc`、Bundle JSX、Generate `dist/` 和 Validate Output。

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
    Build["Plugin Build"]
    UDT["UXP Developer Tool"]
    CCX[".ccx"]

    VS --> TS
    TS --> Node --> Build
    Manifest --> Build
    Build --> UDT --> CCX
```

UXP Developer Tool 用于创建、加载、调试和打包 UXP Plugin。源码构建结果与 UDT 的 `.ccx` Package 操作属于不同步骤。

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
UXP Developer Tool Package
    ↓
.ccx
```

具体 C++ SDK、编译器、平台架构和签名要求必须在引入首个 Hybrid Package 时依据目标 Adobe SDK 固定；当前文档不虚构尚未选定的版本。

## 安装与执行工具不是 Build Tool

- Photoshop Automation/COM 的 `DoJavaScript` 或 `DoJavaScriptFile` 属于 ExtendScript Execute Channel。
- Photoshop、Action、拖放和 UDT Debug 是 Adobe 文档列出的 UXP Script Invocation/Debug Channel。
- Creative Cloud Desktop 与 UPIA 属于 Plugin Install/Management Channel。
- UPIA 的路径、命令、退出码与平台支持必须以官方安装文档为准，代码不得硬编码安装位置。

这些工具不得合并为一个含混的 `IPhotoshopExecutor`。

## 事实依据

- Node.js 24 当前处于 LTS；Node.js 官方建议生产应用采用 Active LTS 或 Maintenance LTS：[Node.js Releases](https://nodejs.org/en/about/previous-releases)。
- pnpm 原生支持 Monorepo，Workspace 根需要 `pnpm-workspace.yaml`：[pnpm Workspace](https://pnpm.io/workspaces)。
- TypeScript 的 `allowJs` 与 `checkJs` 可以检查 JavaScript，`noEmit` 用于禁止产生输出：[allowJs](https://www.typescriptlang.org/tsconfig/allowJs.html)、[checkJs](https://www.typescriptlang.org/tsconfig/checkJs.html)、[noEmit](https://www.typescriptlang.org/tsconfig/noEmit.html)。
- `target: ES3` 在 TypeScript 5.5 中已不再生效：[TypeScript 5.5](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-5.html#disabling-features-deprecated-in-typescript-50)。
- Adobe 的 UXP 示例展示了 TypeScript、webpack、`@types/photoshop` 和 `src/index.ts` 到 `dist/index.js` 的流程：`uxp-photoshop-plugin-samples@1928d832d9351627a319de6e341e3cfad0ef9ced:typescript-webpack-sample/README.md#L3-L33`。
- Adobe 文档说明 ExtendScript 使用 ES3，而 UXP 使用支持 ES6 的 V8：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/uxp-for-you/uxp-for-extend_script-devs/index.md#L27-L36`。

<!-- END: auto-generated -->
