# 离线发行模型
<!-- BEGIN: auto-generated -->

> 状态：目标设计。`dist/`、Artifact 布局和侧车 Metadata 尚待构建工具实现；本文只定义目标发行契约。

## `dist/` 的职责

`src/` 与 `dist/` 的组织、Source of Truth 和禁止直接修改构建产物的规则由[代码组织](../code-guidelines/code-organization.md)维护。本页只保留离线发行 Artifact 的权威布局。

## ExtendScript Artifact

```text
dist/
└─ <group>/
   └─ <package>/
      ├─ <package>.jsx
      └─ package.metadata.json
```

`.jsx` 是 Script Execution Artifact，不需要 Plugin Install。若外部调用方传递文件路径，应调用 `DoJavaScriptFile`；若传递源码字符串，则调用 `DoJavaScript`。依据：`cep-resources@ab5e4e3e53a42fad08e1225a22a991bb1ffe73f6:Documentation/Product specific Documentation/Photoshop Scripting/photoshop-vbs-ref-2020.pdf#p.18`。

## UXP Script Artifact

```text
dist/
└─ <group>/
   └─ <package>/
      ├─ <package>.psjs
      └─ package.metadata.json
```

`.psjs` 是 standalone UXP Script Artifact，不经过 `.ccx` 或 Creative Cloud Desktop Install。Photoshop 23.5 起
支持 `.psjs`；脚本不需要插件 `manifest.json`，其可用模块权限由 Photoshop 管理。依据：

- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/ps-reference/media/uxpscripting.md#L4-L14`
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/scripting/how-it-works/index.md#L67-L82`

## UXP Plugin Artifact

```text
dist/
└─ <package>/
   ├─ <package>.ccx
   └─ package.metadata.json
```

`.ccx` 是可安装的 Plugin Package，不是可执行脚本。UXP Plugin 的 ID、Version、Host、Entrypoints 与 Permissions 等正式 Runtime Metadata 来自插件内的 Adobe `manifest.json`；侧车 `package.metadata.json` 只服务本项目的 Package Catalog，不复制完整 Adobe Manifest。

Manifest v5 引入新的插件权限模型和模态对话框 WebView；完整 v5 功能要求 Photoshop 23.3 / UXP 6.0 或更高版本。依据：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/uxp-guide/uxp-misc/manifest-v5/index.md#L4-L9`。

## UXP Hybrid Plugin Artifact

UXP Hybrid Plugin 使用与 UXP Plugin 相同的离线发行外层布局：`.ccx` 与侧车 `package.metadata.json`。其差异在于 `.ccx` 内的 Plugin Runtime 包含 UXP 部分与 C++ Native Library，构建链和平台验证也因此不同；无需重复上一节的目录围栏。

Hybrid 仍进入 Plugin Installation Lifecycle，并不是 ExtendScript 与 UXP 的组合。依据：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/hybrid-plugins/index.md#L4-L14`。

## 侧车 Metadata

四类发行目录都保留 `package.metadata.json`，用于离线 Package Catalog、Capability Resolution 与发行验证。外部 Package Manager 不应依赖解包 `.ccx` 才能读取本项目自己的基础 Metadata。

侧车 Metadata 属于项目目标协议，不是 Adobe 文件格式或已经发布的 Schema。

<!-- README source: L373-L441, L681-L699, L1933-L1995 -->
<!-- END: auto-generated -->
