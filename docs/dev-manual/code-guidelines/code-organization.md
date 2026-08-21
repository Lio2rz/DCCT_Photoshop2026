# 代码组织
<!-- BEGIN: auto-generated -->

代码组织以 Capability、Package 和 Runtime Boundary 为核心。当前目录仍是目标结构；完整仓库树见[工程骨架](../development/engineering-baseline/project-scaffold.md)。

## 分层原则

```text
Repository
├─ Capability / Contract
├─ Package Metadata
├─ Runtime-specific Source
├─ Runtime-specific Build Pipeline
├─ Tests
└─ Distribution Output
```

Capability 层定义“做什么”；Runtime Implementation 定义“如何在某个 Photoshop Runtime 中实现”。不得为了减少文件数量而把 ExtendScript 与 UXP 源码放入同一 Runtime 模块。

## ExtendScript 组织

开发源码允许三层共享：仓库 Runtime 级 `_shared`、Group 级 `_shared`、Package 私有 `lib`。

```text
extend_script/src/
├─ _shared/
│  ├─ core/
│  │  ├─ result.jsxinc
│  │  └─ error.jsxinc
│  └─ photoshop/
│     └─ document.jsxinc
│
└─ document/
   └─ create/
      ├─ create.jsx
      ├─ package.metadata.json
      └─ lib/
         └─ options.jsxinc
```

Build 必须解析 `.jsxinc` 并生成尽可能 Self-contained 的 `.jsx`。最终 Artifact 不得依赖 `_shared/`、Package `lib/` 或 `typings/` 的源码相对路径。

## UXP Script 组织

每个 Package 将 TypeScript/现代 JavaScript 源码与 Metadata 放在 `uxp/scripts/src/` 的独立目录。构建后只交付 `.psjs` 和 Sidecar；Node、pnpm、TypeScript 与测试文件不得泄漏为 Runtime 依赖。

```text
uxp/scripts/dist/
└─ document/
   └─ create/
      ├─ create.psjs
      └─ package.metadata.json
```

## UXP Plugin 与 Hybrid 组织

`uxp/plugins/` 中的 Plugin Source 必须把 Adobe Manifest、pnpm / TypeScript 工具链和项目 Metadata 分开。Hybrid 在 `uxp/hybrid/<plugin_name>/src/` 内进一步隔离 UXP 与 Native 源码：

```text
uxp/hybrid/<plugin_name>/src/
├─ uxp/
└─ native/
```

构建目录不是正式发行目录；正式发行模型是 `.ccx` 加外置 `package.metadata.json`。Source Metadata 中的 `runtime.manifest` 不得被误用为发行 Sidecar 相邻路径。

## Runtime `src/`、`build/` 与 `dist/`

```text
ExtendScript Source of Truth
    = extend_script/src/

UXP Script Source of Truth
    = uxp/scripts/src/

UXP Plugin Source of Truth
    = uxp/plugins/<plugin_name>/src/

ExtendScript Build Result
    = extend_script/build/<group>/<package>/

ExtendScript Package Result
    = extend_script/dist/extend_script.zip
```

禁止直接修改 Runtime 的 `build/` 或 `dist/`。任何 Artifact 变更都必须回到对应源码、Metadata 或构建工具后
重新生成，并接受结构与内容校验。

## 协议与测试组织

Request/Result Schema、Error Code、测试用例与文档可以跨 Runtime 共享；Photoshop DOM、File API、Runtime Globals、Module System、Async Model、UI 和 Execution Mechanism 必须保留在各自 Runtime Boundary 内。

目录和模块不得成为身份来源：Catalog 从 `package.metadata.json` 发现 Package，Resolver 根据 Capability ID、Host Version、Runtime Availability、Execution Channel 和 Policy 选择 Implementation。

<!-- END: auto-generated -->
