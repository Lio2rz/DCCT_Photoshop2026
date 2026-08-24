# 开发环境
<!-- BEGIN: auto-generated -->

开发环境以 Node.js 24 LTS、pnpm Workspace 和 TypeScript 为统一基线，同时保留 ExtendScript ES3 与 UXP V8
的 Runtime 差异。根 Workspace、Lockfile、TypeScript 配置和 ExtendScript v1 开发 CLI 已经落地；
Photoshop Runtime Package、Rule Contract 与离线检查宿主已经落地；真实 Photoshop Host Test 仍需在目标版本执行。

## 前置工具

1. 安装 Node.js 24 LTS，并确认使用受支持的 LTS 版本。
2. 按 pnpm 官方方式安装 pnpm；精确版本随后由根 `package.json` 的 `packageManager` 固定。
3. 安装 VS Code 或具备同等 TypeScript Language Service 能力的编辑器。
4. 安装目标 Photoshop 版本。开发 UXP Plugin 或调试 UXP Script 时，另行安装并验证 UXP Developer Tool。
5. 只有引入 Hybrid Plugin 时才配置目标平台的 Native C++ 工具链。

开发者使用已提交的根配置和 TypeScript CLI 执行以下检查：

```powershell
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm check:workspace
pnpm check:types
pnpm check:types:extendscript
pnpm test
pnpm validate:extendscript
pnpm build:extendscript
pnpm package:extendscript
```

本地开发与 CI 都必须使用同一 Lockfile。不得以未提交的全局包或本机缓存替代声明的 Workspace 依赖。

## 固定源码位置

| 路径 | 内容 | 构建结果 |
| --- | --- | --- |
| `src/` | 根级 TypeScript CLI 源码 | 仅供开发与 CI 使用，不进入任何 Photoshop Artifact |
| `extend_script/src/` | 原生 ES3 `.jsx` / `.jsxinc`、Metadata 与可选 Rule Manifest | `build/` 中间 JSX、Metadata、`rule.json`；`dist/extend_script.zip` 聚合包 |
| `uxp/scripts/src/` | TypeScript UXP Script 源码与 Metadata | `uxp/scripts/dist/` 下的 `.psjs` 与 Sidecar Metadata |
| `uxp/plugins/<plugin_name>/src/` | TypeScript UXP Plugin Runtime Files | `build/` 下供 UDT 加载的开发输出 |
| `uxp/hybrid/<plugin_name>/src/` | 可选 UXP + Native C++ 源码 | `build/` 下供 UDT 加载的开发输出 |

`src/`、`extend_script/` 与 `uxp/` 均为仓库根级目录。不得把两个 Runtime 目录移入 `src/`，不得把 Runtime-local `dist/` 改成根级统一输出。详见[目录结构](../../structures/directory-structure.md)。

## ExtendScript 开发循环

1. 在 `extend_script/src/` 编写 ES3 兼容 `.jsx` / `.jsxinc`。
2. 从 `extend_script/typings/extend_script.d.ts` 与 `photoshop.d.ts` 加载项目维护的 Runtime 和 Photoshop 2020
   常用 DOM 类型；项目 Contract 类型尚未实现。
3. `pnpm check:types:extendscript` 当前验证 Ambient Declarations 与编译型 Fixtures。目标 Builder 后续必须为
   含预处理指令的 `.jsx` / `.jsxinc` 生成临时检查投影或在 Include Resolution 后检查，且不得写入源码目录。
4. 运行独立 ES3 Policy Check。类型检查不能证明语法和 API 在 ExtendScript Runtime 中可用。
5. 解析 `.jsxinc` 并在 `extend_script/build/` 构建自包含 `.jsx`、Sidecar Metadata 和可选 `rule.json`。
6. 对 Rule Package 运行 `pnpm cli -- check extend_script`；Checker 从 `rule.json` 读取参数与判定契约。
7. 运行 Package 命令重新校验和构建，将非 `example` 组写入 `extend_script/dist/extend_script.zip`。
8. 在明确版本的 Photoshop 中进行 Host Test；离线类型检查、Validator 和 Builder 不能替代 COM 对拍。

`.d.ts` 不是 Adobe Runtime 文件，不参与 Include Resolution、不生成代码、不复制到 `dist/`。TypeScript 的 `target: ES3` 已不能作为转译方案，因此项目不以 `.ts` 作为 ExtendScript Runtime Source。

## UXP 开发循环

UXP Script 与 UXP Plugin 都可以使用 TypeScript，但必须使用独立入口、配置和 Bundle：

- UXP Script 构建为 Photoshop 可读取的纯文本 `.psjs`，不经过 Plugin Manifest 或 `.ccx` 安装流程。
- UXP Plugin 先构建 Runtime Files，再由 UXP Developer Tool 加载和调试；根级 CLI 不生成 `.ccx`，也不执行安装。
- Hybrid Plugin 在 Plugin 流程上增加 Native C++ Build，不与 ExtendScript 混合。

Adobe 的公开示例证明 UXP Plugin 可以结合 TypeScript、webpack 和 `@types/photoshop`，但 Bundler 必须按具体
Plugin 需求选型。根 Workspace 暂不接入 Vite；如后续某个 Plugin 需要 Vite，只在该 Package 内生成供 UDT 使用的
开发输出。`.ccx` 由 UDT 创建，安装由 Creative Cloud Desktop 执行。详见
[工具链](../../development/engineering-baseline/toolchain.md)。

## 开发完成条件

一次开发构建只有同时满足以下条件才可进入测试：依赖可从 Lockfile 复现、静态检查通过、源目录没有构建残留、目标 Artifact 结构通过校验、开发依赖未进入 `dist/`。真实兼容性仍由[测试环境](../testing-environment.md)中的 Photoshop Host Test 决定。

<!-- END: auto-generated -->
