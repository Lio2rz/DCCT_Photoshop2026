# 模块划分
<!-- BEGIN: auto-generated -->

本章定义目标 Package 分类、稳定身份与外部集成职责。所有接口名称都是概念性边界，不是仓库中已经存在的公共 API。

## Automation Package 模型

```mermaid
flowchart TB
    Package["Automation Package"]

    Package --> Script["Script Package"]
    Package --> Plugin["Plugin Package"]

    Script --> ES["ExtendScript"]
    Script --> UXPS["UXP Script"]

    Plugin --> UXPP["UXP Plugin"]
    Plugin --> UXPH["UXP Hybrid Plugin"]

    ES --> JSX[".jsx"]
    UXPS --> PSJS[".psjs"]

    UXPP --> CCX1[".ccx"]
    UXPH --> CCX2[".ccx"]
```

| Package | Runtime | Runtime / Distribution Artifact | 是否需要安装 |
| --- | --- | --- | --- |
| ExtendScript | ExtendScript / ES3 | `.jsx` | 否 |
| UXP Script | UXP / V8 | `.psjs` | 否 |
| UXP Plugin | UXP / V8 | `.ccx` | **是** |
| UXP Hybrid Plugin | UXP / V8 + Native C++ | `.ccx` | **是** |

`.jsx` 与 `.psjs` 进入 Script Execution；`.ccx` 进入 Plugin Installation，再由 Photoshop 加载已安装 Plugin。
完整生命周期见[部署图](uml/deployment-diagram.md)。

## 稳定身份与组织

- Capability ID 表示功能语义，不表示 Runtime。
- 同一 Capability 可以有多个 Runtime Implementation。
- 目标 Runtime Implementation 由 `(id, runtime.type)` 唯一确定。
- Group 只承担逻辑分类职责。
- Physical Path 不作为稳定 Package Identity。
- Catalog 必须读取 `package.metadata.json.id`，不能用目录名推导身份。

## Domain Operation 分离

禁止把脚本执行和插件安装放入一个笼统接口：

```text
IPhotoshopExecutor
├─ ExecuteJsx(...)
└─ InstallCcx(...)
```

目标职责拆分为：

```text
IScriptExecutor
IPluginInstaller
IPluginRegistry
```

关系是：

```text
IScriptExecutor
    └─ ExtendScriptExecutor
        └─ DoJavaScript / DoJavaScriptFile

IPluginInstaller
    └─ UxpPluginInstaller
        └─ CCD / UPIA

IPluginRegistry
    └─ Query installed plugin state
```

`DoJavaScript` 接收脚本文本，`DoJavaScriptFile` 接收脚本文件路径；二者都属于 ExtendScript Script Execution。
CCD / UPIA 属于 Plugin Installation / Management，不执行 Plugin Command。

## 目标外部接口职责

### `IPackageCatalog`

负责：

```text
Discover
Read Metadata
Index Capability
Query Runtime Implementation
```

### `ICapabilityResolver`

根据：

```text
Capability ID
Photoshop Version
Runtime Availability
Execution Channel
Policy
```

选择 Package Implementation。解析流程见[活动图](uml/activity-diagram.md)。

### `IScriptExecutor`

只负责：

```text
Execute Script
```

目标设计首先为当前正式外部执行通道提供 `ExtendScriptExecutor`。UXP Script 外部执行能力只能在 Adobe 提供并确认稳定、受支持的调用机制后实现；不能用伪实现填充预留边界。

### `IPluginInstaller`

只负责 UXP Plugin：

```text
Install
Remove
```

### `IPluginRegistry`

负责：

```text
List
Query Installation State
Version Detection
```

总体连接关系见[组件图](uml/component-diagram.md)。

<!-- END: auto-generated -->
