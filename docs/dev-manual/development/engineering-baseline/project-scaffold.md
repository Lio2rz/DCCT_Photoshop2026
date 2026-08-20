# 工程骨架
<!-- BEGIN: auto-generated -->

本页保留历史 README 审计得出的 Automation Package 最小骨架，并应用后续确认的技术选型。它不是当前文件系统快照；没有 Native C++ 需求时可暂不创建 `uxp/hybrid/`。

## 完整目标仓库树

完整目标树及各目录职责以[目录结构](../../structures/directory-structure.md#目录结构)为权威来源。本页不保留目录树副本。

`src/`、`extend_script/` 与 `uxp/` 均保持为仓库根级目录。不得把两个 Runtime 目录移动到 `src/` 下，也不得把各 Runtime 的 `dist/` 合并成根级 `dist/`；完整位置以[目录结构](../../structures/directory-structure.md#目录结构)为唯一依据。

## Automation Package 最小结构

### ExtendScript

```text
<package_name>/
├─ <package_name>.jsx
└─ package.metadata.json
```

### UXP Script

```text
<package_name>/
├─ <package_name>.psjs
└─ package.metadata.json
```

UXP Script 不需要 UXP Plugin `manifest.json`。

### UXP Plugin Source

```text
<plugin_name>/
├─ package.metadata.json
├─ manifest.json
├─ package.json
├─ tsconfig.json
└─ src/
```

### UXP Plugin Distribution

```text
<plugin_name>/
├─ <plugin_name>.ccx
└─ package.metadata.json
```

```text
.ccx
    = Adobe Install Artifact

package.metadata.json
    = Automation Framework Sidecar Metadata
```

外部 Package Manager 不应通过解包 `.ccx` 才能获取本项目基础 Metadata。

## ExtendScript 源码与自包含产物

ExtendScript 的 `_shared`、Group Shared、Package `lib` 分层和自包含产物规则见[代码组织](../../code-guidelines/code-organization.md#extend_script-组织)；构建流程见[开发](../development.md#extend_script)。

## UXP Script 产物

UXP Script 的源码组织、构建结果及“不经过 `.ccx`/Creative Cloud Desktop”的规则见
[开发](../development.md#uxp-script)。

## 四类正式 Artifact 结构

四类 `dist/` 布局、Artifact 与 Sidecar 的权威定义见[离线发行模型](../../deploy/offline-distribution-model.md#dist-的职责)。本页仅保留源码 Package 的最小骨架。

<!-- END: auto-generated -->
