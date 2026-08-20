# 骨架实现计划
<!-- BEGIN: auto-generated -->

本计划把历史 README 审计结果与后续确认的目录、环境和工具链决策按依赖顺序排列，不增加发布日期、负责人或已经完成的断言。

## 阶段一：锁定 Contract 与 Metadata

1. 审计并定稿 `package.metadata.json` 字段语义。
2. 区分项目 Metadata、npm `package.json` 与 Adobe `manifest.json`。
3. 定义 Request、Result 与 Error Contract。
4. 明确 Capability ID、`(id, runtime.type)` 唯一性以及 Locale Fallback。
5. 解决草案中尚未闭合的 `description`、`distribution`、`interactive` 与 Plugin Distribution 定位语义；在解决前不生成伪 Schema。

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
tools/
├─ build.py
└─ validate.py
```

根配置必须固定 Node、pnpm 与 TypeScript 范围。工具以实际 Package Metadata 为输入，不从目录名或文件名推导身份、Runtime 或 Entry。`build.py`、`validate.py` 是当前权威目录树中的保留入口名；在另行确认其实现职责前，本计划不擅自重命名或宣称已经实现。

## 阶段三：稳定 ExtendScript 路径

1. 建立根级 `extend_script/`，在 `extend_script/src/` 维护 ES3 源码与 `.jsxinc` 共享模块，在 `extend_script/typings/` 维护 `.d.ts`，并保留独立工具、测试和输出目录。
2. 建立 `checkJs + noEmit` 检查配置和 `.jsxinc` 临时检查投影，同时独立校验 ES3 Policy。
3. 解析并打包 `.jsxinc`。
4. 在 `extend_script/dist/` 生成 Self-contained `.jsx` 与 Sidecar Metadata，排除 `.d.ts`、`extend_script/src/` 和开发工具。
5. 实现经校验的外部执行通道，并明确 `DoJavaScript` 与 `DoJavaScriptFile` 的输入差异。
6. 对请求、结果、错误和序列化执行 Contract Test 与 Photoshop Host Test。

ExtendScript 是目标设计首先保持稳定的外部自动化路径。

## 阶段四：建立 UXP Script 独立流水线

1. 建立根级 `uxp/` 与 `uxp/scripts/`，在 `uxp/scripts/src/` 维护 TypeScript 源码和 Metadata。
2. Type Check、Bundle / Transform 后生成 `.psjs`。
3. 与 `package.metadata.json` 组成 Self-contained Script Package。
4. 使用 Photoshop 与 UXP Developer Tool 文档支持的入口验证。
5. 在 Adobe 确认正式外部调用机制以前，不实现第三方桌面透明替换或伪 `UxpScriptExecutor`。

## 阶段五：建立 UXP Plugin 流水线

1. 在 `uxp/plugins/<plugin_name>/` 建立 Adobe `manifest.json`、项目 Metadata、pnpm / TypeScript Toolchain、`src/`、`build/` 与 `dist/`。
2. 构建 Plugin Runtime Files。
3. 使用 UXP Developer Tool 进行开发期 Load / Debug 和 Package。
4. 生成 `.ccx` 与外部 Framework 可读取的 Sidecar Metadata。
5. 通过 CCD / UPIA 验证 Install / Remove / List，再由 Photoshop 验证加载；安装成功不作为 Plugin Command 执行成功。

## 阶段六：按需增加 Hybrid Plugin

只有出现 Native C++ 的实际需求时才建立 `uxp/hybrid/`。Hybrid Pipeline 需要同时构建 UXP 与 Native Library，并继续遵守 `.ccx` 分发和 Plugin 安装生命周期。

## 阶段七：全链路验证

- Schema 与 Package Structure Validation
- Build Output Layout Test
- Request / Result Contract Test
- Runtime / Host Compatibility Test
- Plugin Version 与 Adobe Manifest 一致性检查
- Script `runtime.entry` 在最终 Distribution Package 中的存在性检查
- 对文档中“目标”与“已实现”措辞进行状态审计

完整目标目录见[目录结构](../../structures/directory-structure.md)，测试分层见[测试](../../tests/tests.md)。

<!-- END: auto-generated -->
