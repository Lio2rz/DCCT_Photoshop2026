# 骨架实现计划
<!-- BEGIN: auto-generated -->

本计划把历史 README 审计结果与后续确认的目录、环境和工具链决策按依赖顺序排列。根 Workspace 配置基线已经落地；其余阶段仍不增加发布日期、负责人或未经验证的完成断言。

## 阶段一：锁定 Contract 与 Metadata

1. 审计并定稿 `package.metadata.json` 字段语义；ExtendScript v1 分支已经落地。
2. 区分项目 Metadata、npm `package.json` 与 Adobe `manifest.json`。
3. 定义 Request、Result 与 Error Contract。
4. 明确 Capability ID、`(id, runtime.type)` 唯一性以及 Locale Fallback。
5. ExtendScript 已定义 `description` 与 `interactive`；UXP `distribution` 与 Plugin Distribution 定位语义仍待闭合。

目标目录：

```text
schemas/
├─ package-metadata.schema.json
└─ contracts/
   ├─ request.schema.json
   └─ result.schema.json
```

## 阶段二：建立仓库级工具入口

采用 Node.js 24 LTS、pnpm Workspace 与 TypeScript，先建立可复现依赖和仓库级工具入口：

```text
package.json
pnpm-workspace.yaml
pnpm-lock.yaml
tsconfig.base.json
src/
├─ cli.ts
└─ commands/
   ├─ create.ts
   ├─ validate.ts
   ├─ build.ts
   └─ package.ts
```

根配置、单一 Lockfile 和分层 TypeScript CLI 已实现。`src/cli.ts` 与 `commands/*.ts` 是封装入口，
ExtendScript 子功能位于 `src/extendscript/`；工具以 Package Metadata 为身份和 Entry 来源，不从目录推导。

## 阶段三：稳定 ExtendScript 路径

1. 建立根级 `extend_script/`，在 `extend_script/src/` 维护 ES3 源码与 `.jsxinc` 共享模块，
   在 `extend_script/typings/` 维护 `.d.ts`，并保留独立测试和输出目录；该目录、首版 Typings 与根级
   TypeScript CLI 编排已经落地。
2. `noEmit` Typings 检查与编译型 Fixtures 已实现；原始 `.jsx` / `.jsxinc` 的临时检查投影仍待实现，
   ES3 Policy 继续独立校验 Runtime 语法边界。
3. 解析并打包 `.jsxinc`。ES3 Policy、Include Resolution 与循环/越界检查已经实现。
4. 在 `extend_script/build/` 生成 Self-contained `.jsx` 与 Sidecar Metadata，再由独立 Package 命令将非
   `example` 组聚合为 `extend_script/dist/extend_script.zip`；该链路已经实现。
5. 实现经校验的外部执行通道，并明确 `DoJavaScript` 与 `DoJavaScriptFile` 的输入差异。
6. 对请求、结果、错误和序列化执行 Contract Test 与 Photoshop Host Test。

ExtendScript 是目标设计首先保持稳定的外部自动化路径。

Windows ExtendScript 文件执行通道已经实现；本阶段仍未完成原始源码的 `checkJs` 临时投影、Request/Result
Contract、跨平台或 UXP Executor 和 Photoshop Host Test；
离线 CLI 通过不表示 Runtime Compatibility 已验证。

## 阶段四：建立 UXP Script 独立流水线

1. 建立根级 `uxp/` 与 `uxp/scripts/`，在 `uxp/scripts/src/` 维护 TypeScript 源码和 Metadata。
2. Type Check、Bundle / Transform 后生成 `.psjs`。
3. 与 `package.metadata.json` 组成 Self-contained Script Package。
4. 使用 Photoshop 与 UXP Developer Tool 文档支持的入口验证。
5. 在 Adobe 确认正式外部调用机制以前，不实现第三方桌面透明替换或伪 `UxpScriptExecutor`。

## 阶段五：建立 UXP Plugin 开发流水线

1. 在 `uxp/plugins/<plugin_name>/` 建立 Adobe `manifest.json`、项目 Metadata、Package-local TypeScript 配置、
   `src/` 与 `build/`。
2. 构建并校验供 UXP Developer Tool 加载的 Plugin Runtime Files。
3. 使用 UXP Developer Tool 进行开发期 Load / Debug；根级 CLI 到此为止。
4. Vite 不进入根 Workspace 基线；仅当具体 Plugin 的 UI 或依赖图确有需要时，才作为 Package-local Bundler 引入。

`.ccx` 只能由 UXP Developer Tool 创建，安装由 Creative Cloud Desktop 执行；两者属于仓库 CLI 范围之外的
Adobe 工具操作，不在本开发流水线中实现自动化。

## 阶段六：按需增加 Hybrid Plugin

只有出现 Native C++ 的实际需求时才建立 `uxp/hybrid/`。Hybrid 开发流水线同时构建 UXP 与 Native Library，
并由 UDT 负责开发期 Load / Debug；`.ccx` Package 与 CCD Install 仍在仓库 CLI 范围之外。

## 阶段七：全链路验证

- Schema 与 Package Structure Validation
- Build Output Layout Test
- Request / Result Contract Test
- Runtime / Host Compatibility Test
- Plugin 开发输出与 Adobe Manifest 一致性检查
- Script `runtime.entry` 在最终 Distribution Package 中的存在性检查
- 对文档中“目标”与“已实现”措辞进行状态审计

完整目标目录见[目录结构](../../structures/directory-structure.md)，测试分层见[测试](../../tests/tests.md)。

<!-- END: auto-generated -->
