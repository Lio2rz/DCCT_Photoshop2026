# 配置
<!-- BEGIN: auto-generated -->

本页完整承接根 README 中三类 Metadata、`package.metadata.json` 草案、全部配置 JSON 示例和字段片段。除 Adobe `manifest.json` 与 npm `package.json` 的既有语义外，本文定义的 `package.metadata.json` 仍是**目标设计草案**，当前仓库尚无 Schema 文件或 Loader 实现。

## 三类 JSON 文件的职责

| 文件 | 所属体系 | 职责 |
| --- | --- | --- |
| `package.metadata.json` | 本项目 | Automation Package / Capability Metadata |
| `package.json` | npm / Node.js | JavaScript / TypeScript Build Toolchain |
| `manifest.json` | Adobe UXP | UXP Plugin Runtime Manifest |

```mermaid
flowchart LR
    Metadata["package.metadata.json"]
    NPM["package.json"]
    Manifest["manifest.json"]

    Metadata --> Framework["Automation Framework"]
    NPM --> Toolchain["Node / TypeScript Toolchain"]
    Manifest --> Adobe["Adobe UXP Runtime"]
```

边界规则：

- Photoshop/UXP Runtime 不把本项目的 `package.metadata.json` 当作 Adobe Manifest。
- npm `package.json` 只服务于 Node/TypeScript 工具链，不承载 Automation Package Metadata。
- Adobe `manifest.json` 是 UXP Plugin 的 Host、Permissions、Entrypoints 和 Adobe Plugin ID 等 Runtime 配置的正式来源。
- `package.metadata.json` 不复制完整 Adobe Manifest，也不能替代它。

### npm `package.json` 示例（README L608–L616）

```json
{
    "private": true,
    "scripts": {
        "build": "..."
    },
    "devDependencies": {}
}
```

## `package.metadata.json` 的目标用途

Sidecar Metadata 计划描述：

- Capability ID。
- Runtime Implementation / Package Version。
- Runtime Type。
- Script Entry 或源码/构建期 Plugin Manifest Locator。
- Script Host Compatibility。
- 实际验证过的 Photoshop 版本。
- Localized Display Metadata。
- 是否允许交互。
- Plugin 发行格式。
- Automation Framework 发现、校验和管理 Package 所需的信息。

### ExtendScript 完整示例（README L707–L731）

`24.0` 只是该示例 Capability 的约束，不是整个项目的统一最低版本。

```json
{
    "schemaVersion": 1,
    "id": "photoshop.document.create",
    "version": "1.0.0",
    "runtime": {
        "type": "extend_script",
        "entry": "create.jsx"
    },
    "host": {
        "application": "photoshop",
        "minVersion": "24.0"
    },
    "displayName": {
        "en-US": "Create Document",
        "zh-CN": "创建文档",
        "zh-TW": "建立文件",
        "ja-JP": "ドキュメントを作成"
    },
    "description": {
        "en-US": "Creates a Photoshop document.",
        "zh-CN": "创建 Photoshop 文档。"
    }
}
```

### UXP Script 完整示例（README L737–L755）

```json
{
    "schemaVersion": 1,
    "id": "photoshop.document.create",
    "version": "2.0.0",
    "runtime": {
        "type": "uxp-script",
        "entry": "create.psjs"
    },
    "host": {
        "application": "photoshop",
        "minVersion": "23.5"
    },
    "displayName": {
        "en-US": "Create Document",
        "zh-CN": "创建文档"
    }
}
```

Photoshop standalone UXP Scripting 从 Photoshop 23.5 开始提供 `.psjs` 支持。该事实需要在参考资料页保留 Adobe 来源。

### UXP Plugin 源码/构建期示例（README L763–L780）

```json
{
    "schemaVersion": 1,
    "id": "photoshop.export.asset_exporter",
    "version": "1.0.0",
    "runtime": {
        "type": "uxp-plugin",
        "manifest": "manifest.json"
    },
    "distribution": {
        "format": "ccx"
    },
    "displayName": {
        "en-US": "Asset Exporter",
        "zh-CN": "资源导出器"
    }
}
```

这里的 `runtime.manifest` 只允许出现在源码/构建期 Metadata 中，并相对于 **Source Package Root** 解析。正式 Distribution Package 只有 `.ccx` 与外置 Sidecar 时，不得假设 Sidecar 相邻目录仍存在 `manifest.json`。

UXP Plugin 的 Host Compatibility、Permissions、Entrypoints 和 Adobe Plugin ID 由 Adobe `manifest.json` 定义；自定义 Metadata 不复制完整 Runtime 配置。

### UXP Hybrid Plugin 源码/构建期示例（README L796–L813）

```json
{
    "schemaVersion": 1,
    "id": "photoshop.image.native_processor",
    "version": "1.0.0",
    "runtime": {
        "type": "uxp-hybrid",
        "manifest": "manifest.json"
    },
    "distribution": {
        "format": "ccx"
    },
    "displayName": {
        "en-US": "Native Image Processor",
        "zh-CN": "原生图像处理器"
    }
}
```

Hybrid 的 Manifest Locator 与 Distribution Sidecar 遵循同一阶段边界。

## 字段定义

### `schemaVersion`

原始字段片段（README L821–L825）：

```json
{
    "schemaVersion": 1
}
```

该值表示 `package.metadata.json` 自身的 Schema Version，与 Runtime Implementation / Package Version 独立。

### `id`

原始字段片段（README L841–L845）：

```json
{
    "id": "photoshop.document.create"
}
```

Capability ID 的命名格式与示例以[命名规范](../code-guidelines/naming-conventions.md#capability-id)为权威来源。

`id` 表示“该功能是什么”，而不是“使用哪种 Runtime 实现”。同一 Capability 可以同时有 ExtendScript 与 UXP Implementation；同一 Runtime 下 `(id, runtime.type)` 必须唯一。Physical Path 不是稳定身份。

### `version`

原始字段片段（README L898–L902）：

```json
{
    "version": "1.0.0"
}
```

表示当前 Runtime Implementation / Package Version，目标格式为 `MAJOR.MINOR.PATCH`。如最终 Schema 采用 SemVer，必须在 Schema 中明确校验规则。UXP Plugin 的 Sidecar Version 原则上与 `manifest.json.version` 一致，并由 Build Validation 校验。

### `runtime.type`

允许值：

```text
extend_script
uxp-script
uxp-plugin
uxp-hybrid
```

### `runtime.entry`

仅 Script Package 使用。ExtendScript 字段片段（README L947–L954）：

```json
{
    "runtime": {
        "type": "extend_script",
        "entry": "create.jsx"
    }
}
```

UXP Script 字段片段（README L958–L965）：

```json
{
    "runtime": {
        "type": "uxp-script",
        "entry": "create.psjs"
    }
}
```

`entry` 相对于最终 Package Root。调用器不得通过“目录名等于文件名”推断入口；名称一致只是一项项目约定。

命名章节中的 Loader 片段（README L1172–L1178）同样表达这一规则：

```json
{
    "runtime": {
        "entry": "create_document.jsx"
    }
}
```

### `runtime.manifest`

原始字段片段（README L985–L992）：

```json
{
    "runtime": {
        "type": "uxp-plugin",
        "manifest": "manifest.json"
    }
}
```

修正后的目标语义：

- 只用于 `uxp-plugin` 与 `uxp-hybrid` 的源码/构建期 Metadata。
- 路径相对于 Source Package Root，并且在 Build/Package 前必须存在。
- 它只定位 Adobe Runtime Manifest，不复制 Manifest 内容。
- 创建 `.ccx` 后，Distribution Sidecar 不得再用该相对路径定位包内 Manifest；发行期可省略该字段，或由未来 Schema 使用明确的阶段化结构表达。
- Adobe Manifest 始终是 Plugin Runtime 配置的正式来源。

### `host`

Script Package 的最小字段片段（README L1002–L1009）：

```json
{
    "host": {
        "application": "photoshop",
        "minVersion": "24.0"
    }
}
```

带可选最高版本的字段片段（README L1013–L1021）：

```json
{
    "host": {
        "application": "photoshop",
        "minVersion": "24.0",
        "maxVersion": "27.99"
    }
}
```

`24.0` 和 `27.99` 都是示例值，不是项目级默认值。未声明 `maxVersion` 只表示没有定义上限，不代表验证全部未来 Photoshop Version。UXP Plugin 的 Host Runtime Compatibility 以 `manifest.json.host` 为正式来源，本项目 Metadata 原则上不重复定义。

### `testedVersions`

原始扩展片段（README L1043–L1051）：

```json
{
    "testedVersions": [
        "24.0",
        "25.0",
        "26.0"
    ]
}
```

该数组只记录实际完成 Host Test 的版本，不扩大 Compatibility 声明。

### `displayName`

原始字段片段（README L1065–L1074）：

```json
{
    "displayName": {
        "en-US": "Create Document",
        "zh-CN": "创建文档",
        "zh-TW": "建立文件",
        "ja-JP": "ドキュメントを作成"
    }
}
```

修正后的 Locale 规则：

- Locale Key 使用 BCP 47 风格，如 `en-US`、`zh-CN`、`zh-TW`、`ja-JP`。
- 上述四项是项目首批支持集合，不表示每个 Package 必须同时提供四项。
- Map 至少包含一个非空值；推荐提供 `en-US` 作为跨语言默认值。
- Fallback 顺序为：当前 Locale 精确匹配 → 同语言匹配 → `en-US` → Package ID。
- `description` 使用与 `displayName` 相同的 Locale Map 和 fallback；它是可选字段，但一旦存在也必须至少有一个非空值。

```mermaid
flowchart LR
    Current["Current Locale"]
    Language["Language Match"]
    EN["en-US"]
    ID["Package ID"]

    Current -->|Missing| Language
    Language -->|Missing| EN
    EN -->|Missing| ID
```

### `description`

`description` 在 README 的 ExtendScript 完整示例中出现，但原字段定义遗漏。目标 Schema 将其定义为可选的 Localized String Map，键、非空规则和 fallback 与 `displayName` 相同。

### `distribution.format`

`distribution.format` 在 UXP Plugin 与 Hybrid 示例中出现，但原字段定义遗漏。目标语义为：

- 只适用于 `uxp-plugin` 与 `uxp-hybrid`。
- 当前唯一计划值为 `ccx`。
- 表示正式 Adobe Plugin Distribution Artifact 格式，不表示该文件可作为脚本执行。
- `.ccx` 外置 Sidecar 的存在是本项目发行模型，不属于 Adobe `.ccx` 内部规范。

### `interactive`

允许交互的原始字段片段（README L1705–L1709）：

```json
{
    "interactive": true
}
```

默认非交互片段（README L1713–L1717）：

```json
{
    "interactive": false
}
```

目标规则：该字段只描述可直接执行的 Script Package；省略时等价于 `false`。`false` 表示正常自动化控制流不得依赖 `alert()`、`confirm()` 或 `prompt()`；`true` 必须由调用方在执行前显式允许交互。

## Adobe Manifest v5

原始示例来自 README L1448–L1452：

```json
{
    "manifestVersion": 5
}
```

该片段属于 Adobe `manifest.json`，不是 `package.metadata.json`。新插件优先评估 Manifest v5，但实际选择必须满足目标 Photoshop/UXP Host 版本及 API 需求。

## 源码 Metadata 与发行 Sidecar

```text
Plugin Source Package
├─ package.metadata.json    # 可含 runtime.manifest
├─ manifest.json
├─ package.json
├─ tsconfig.json
└─ src/

Plugin Distribution Package
├─ <plugin>.ccx
└─ package.metadata.json    # 外置 Sidecar，不按相邻路径解析包内 manifest
```

外部 Package Manager 不应通过解包 `.ccx` 才能获得本项目自己的基础 Package Metadata。

## 配置验证清单

Build 前至少验证：Package Directory、Metadata JSON、`schemaVersion`、Capability ID、Runtime Type、Runtime Entry/Manifest、Package Version、Host Compatibility、重复 Runtime Implementation、Localization、Interaction Policy 和 Output Structure。

对于 Plugin，校验 Source Metadata Version 与 Adobe Manifest Version；对于 Script，校验 `runtime.entry` 在最终 Distribution Package 中真实存在。

统一 Result/Error 协议的两个 JSON 示例迁移到[开发](../development/development.md)，避免把运行契约误认为配置文件。

<!-- END: auto-generated -->
