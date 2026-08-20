# 骨架实现计划
<!-- BEGIN: auto-generated -->

本计划把 README 的目标结构和流水线按依赖顺序排列，不增加发布日期、负责人或已经完成的断言。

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

计划建立发现、结构校验、Metadata 校验、构建调度和输出验证能力：

```text
tools/
├─ build.py
└─ validate.py
```

工具必须以实际 Package Metadata 为输入，不从目录名或文件名推导身份、Runtime 或 Entry。

## 阶段三：稳定 ExtendScript 路径

1. 建立 ES3 源码、`.jsxinc` 共享模块、类型提示、测试和构建目录。
2. 校验 ES3 Policy，解析并打包 `.jsxinc`。
3. 生成 Self-contained `.jsx` 与 Sidecar Metadata。
4. 实现经校验的外部执行通道，并明确 `DoJavaScript` 与 `DoJavaScriptFile` 的输入差异。
5. 对请求、结果、错误和序列化执行 Contract Test 与 Photoshop Host Test。

ExtendScript 是目标设计首先保持稳定的外部自动化路径。

## 阶段四：建立 UXP Script 独立流水线

1. 建立 TypeScript / Modern JavaScript 源码和测试目录。
2. Type Check、Bundle / Transform 后生成 `.psjs`。
3. 与 `package.metadata.json` 组成 Self-contained Script Package。
4. 使用 Photoshop 与 UXP Developer Tool 文档支持的入口验证。
5. 在 Adobe 确认正式外部调用机制以前，不实现第三方桌面透明替换或伪 `UxpScriptExecutor`。

## 阶段五：建立 UXP Plugin 流水线

1. 建立 Plugin Source、Adobe `manifest.json` 和 Node / TypeScript Toolchain。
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
