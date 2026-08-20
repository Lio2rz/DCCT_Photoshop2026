# 系统要求
<!-- BEGIN: auto-generated -->

本页记录目标开发环境和 Runtime 约束，不表示仓库已经安装或配置这些工具。通用构建环境采用 Node.js 24 LTS、pnpm 与 TypeScript；Photoshop 版本仍必须由目标 Capability 的 Adobe API 需求和 Photoshop Host Test 决定。安装和配置流程见[开发环境](../environments/developments/developments.md)。

## 通用开发工具

| 工具 | 目标基线 | 职责 |
| --- | --- | --- |
| Node.js | 24 LTS | 执行构建、校验、测试和打包工具；不属于 Photoshop Runtime |
| pnpm | 由根 `package.json` 的 `packageManager` 固定 | 管理 Monorepo Workspace、依赖和唯一 Lockfile |
| TypeScript | 由 `pnpm-lock.yaml` 固定 | 构建 UXP 源码；为 ExtendScript JavaScript 提供无输出静态检查 |
| VS Code | 团队支持版本 | 编辑 `.jsx`、`.jsxinc`、`.ts`、JSON 与 `.d.ts` |
| Photoshop | 按 Package 兼容范围 | 执行真实 Host Test |
| UXP Developer Tool | 与目标 UXP/Photoshop 组合验证 | 加载、调试和打包 UXP Plugin，并支持 Adobe 文档列出的 UXP Script 调试流程 |

Node.js 官方建议生产应用使用 Active LTS 或 Maintenance LTS；截至本基线日期，24 为 LTS，因此项目选择 Node.js 24 LTS。pnpm 和 TypeScript 的精确版本必须在配置落地时提交到版本控制，不能依赖开发者机器上的未固定全局版本。

## Photoshop Host 基线

| Runtime | 最低已知技术前提 | 版本策略 |
| --- | --- | --- |
| ExtendScript | Photoshop 的 ExtendScript/Automation 能力；源码按 ES3 兼容策略编写 | 每个 Package 在 `host.minVersion` 中声明自身要求 |
| UXP Script | Photoshop 23.5 起提供 standalone `.psjs` | `host.minVersion` 不得低于脚本所用 API 的实际最低版本 |
| UXP Plugin | 支持目标 Manifest Version 和所用 UXP API 的 Photoshop | Host Compatibility 以 Adobe `manifest.json` 为正式来源 |
| UXP Hybrid Plugin | 支持 Hybrid Plugin 的 Photoshop/UXP Host，并具备 Native C++ 构建环境 | 由 Manifest、C++ SDK 与实际 Host Test 联合确定 |

`24.0` 只在原始 Metadata 中作为某个示例 Capability 的约束出现，不是整个项目统一要求。不能把示例值升级成平台基线。

未声明 `maxVersion` 只表示 Metadata 没有设置最高兼容版本，不表示已经验证全部未来 Photoshop 版本。实际测试版本应写入独立的 `testedVersions`，并保持：

```text
Compatibility
    ≠
Test Coverage
```

## ExtendScript 环境

ExtendScript Runtime 以 ECMAScript 3 兼容性为开发基线。编辑器能够识别现代 JavaScript，不代表 Photoshop ExtendScript Runtime 能执行这些语法或 API。

目标开发环境包括：

- VS Code，用于编辑。
- 项目维护的 `extend_script/typings/*.d.ts` 已提供 ExtendScript Runtime 与 Photoshop 2020 常用 DOM 的开发期
  类型信息；项目 Contract 类型将在对应 Schema 实现后再增加。
- 经版本验证的 ExtendScript 调试工具，用于 Photoshop Host 调试。
- Node.js 24 LTS、pnpm 与 TypeScript，供规划中的 Build、Validate 和 Test 开发工具使用。
- 安装了目标 Photoshop 版本的真实 Host 环境。

TypeScript 对可直接解析的 `.jsx` 以及 Builder 为 `.jsxinc` 生成的临时检查投影启用 `allowJs`、`checkJs` 与 `noEmit`。`.d.ts` 不参与拼接或打包；ES3 语法兼容性必须由独立检查器和 Photoshop Host Test 保障。TypeScript 5.5 已使 `target: ES3` 不再生效，因此不得把 `tsc` 当作 ExtendScript ES3 代码生成器。

最终 ExtendScript Package 不得依赖 Node.js、pnpm、TypeScript、`.d.ts`、Python、Poetry、pip 或源码树中的
共享 include 路径。规划中的根级 TypeScript CLI 只属于开发与构建环境，不进入 Photoshop Runtime Artifact。

若 Windows 外部程序经 Photoshop Automation/COM 调用脚本，集成层必须明确使用 `DoJavaScript` 传递脚本文本，还是使用 `DoJavaScriptFile` 传递文件路径。

## UXP Script 环境

目标开发环境包括：

- 支持 `.psjs` 的 Photoshop 23.5 或更高版本。
- VS Code。
- Node.js 24 LTS、pnpm 和 TypeScript 构建工具链。
- UXP Developer Tool，用于 Adobe 支持范围内的脚本调试。

最终 Runtime Artifact 必须是 `.psjs`；TypeScript 与 Node.js 只属于开发和 Build Toolchain。UXP Script 不需要
UXP Plugin `manifest.json`，也不经过 `.ccx` 或 Creative Cloud Desktop Install。

Adobe 公开 Photoshop UXP Scripting 文档列出的运行入口包括 `File > Scripts > Browse...`、拖放、Photoshop Action 与 UXP Developer Tool 调试。在没有额外官方接口证据时，不把这些入口推导为第三方外部程序 API。

## UXP Plugin 环境

目标开发环境包括：

- VS Code、Node.js 与 TypeScript 构建工具链。
- 插件根目录中的 Adobe `manifest.json`。
- UXP Developer Tool，用于创建、加载、调试和打包插件。
- Creative Cloud Desktop，用于安装 UDT 创建的 `.ccx`；仓库 CLI 不自动执行安装。

新插件优先评估 Manifest v5；选择前必须同时核对目标 Photoshop/UXP Host 的支持版本、Permissions Model 和所用 API。不能仅因为编辑器或 UDT 接受 Manifest 就宣称目标 Photoshop 兼容。

## UXP Hybrid Plugin 环境

Hybrid Plugin 是 UXP Plugin 与 Native C++ Library 的组合，不是 UXP 与 ExtendScript 的组合。除常规 UXP Plugin 工具链外，还需要：

- 与目标 Adobe Hybrid SDK/示例兼容的 C++ 编译器和构建系统。
- 对应平台和架构的 Native Library 构建配置。
- 在真实 Photoshop Host 中验证 JS/Native 边界、加载、安装和卸载。

没有 Native C++ 需求时，目标工程可以暂不创建 `uxp/hybrid/`。

## 验证环境

在正式声称兼容前至少需要四层环境：

1. Schema Test：验证项目 Metadata、Adobe Manifest 和 Request/Result Schema。
2. Build Test：验证 Source 到预期 Distribution Layout。
3. Contract Test：验证 Arguments、Result、Error 与 Serialization。
4. Photoshop Host Test：在明确版本的真实 Photoshop 中执行或加载 Artifact。

Photoshop Host Test 是 Runtime Compatibility 的最终依据。

<!-- END: auto-generated -->
