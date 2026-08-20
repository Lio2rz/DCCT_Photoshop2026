# Adobe Photoshop Automation

本项目用于开发、组织、验证、构建、交付和管理 Adobe Photoshop 自动化与扩展能力。

项目同时面向以下 Photoshop Runtime / Extensibility 模型：

* **ExtendScript**

    * `.jsx`
    * ES3（ECMAScript 3）兼容运行时
    * 当前主要用于外部程序通过 Photoshop Automation / COM `DoJavaScript` 直接执行自动化脚本
* **UXP Script**

    * `.psjs`
    * UXP / V8 JavaScript Runtime
    * 用于现代 Photoshop 单文件脚本
* **UXP Plugin**

    * JavaScript / TypeScript + UXP
    * 通过 Adobe `manifest.json` 描述 Plugin
    * 构建并打包为 `.ccx`
    * 通过 Creative Cloud Desktop（CCD）或 Unified Plugin Installer Agent（UPIA）安装
* **UXP Hybrid Plugin**

    * UXP JavaScript / TypeScript + Native C++
    * 使用 UXP Plugin 生命周期及 `.ccx` 分发/安装模型

Adobe 当前仍将 ExtendScript 描述为基于 ES3 的旧 JavaScript Runtime，而 UXP 使用现代 V8 JavaScript Runtime。两者在语言能力、Photoshop API、异步模型和执行上下文上存在明显差异，因此本项目不尝试共享 Runtime 源码或统一编译链。

本项目采用：

> **Monorepo + Runtime Boundary + Unified Package Metadata**

在仓库级统一管理 Capability、Package Metadata、协议和测试语义，同时保持 ExtendScript 与 UXP 的源码、构建、执行和安装生命周期相互独立。

---

## 1. 设计目标

本项目主要解决以下问题：

1. 为大量 Photoshop 自动化能力建立统一的目录和 Package 规范。
2. 为外部程序提供稳定的 Capability ID 和 Package Metadata。
3. 明确区分 ExtendScript、UXP Script、UXP Plugin 和 UXP Hybrid Plugin。
4. 明确区分：

    * Build
    * Package
    * Install
    * Execute
    * Load / Runtime
5. 保持当前 ExtendScript 自动化能力稳定，同时为未来 UXP 迁移保留明确边界。
6. 避免将 ExtendScript 与 UXP Runtime 源码强行混合。
7. 避免将项目自定义 Metadata 与 npm `package.json`、Adobe UXP `manifest.json` 混淆。
8. 保证最终交付 Artifact 可以被外部 Automation Framework 稳定发现、校验和管理。

---

# 2. 总体架构

```mermaid
flowchart TB
    Root["Adobe Photoshop Automation"]

    Root --> Capability["Capability Layer"]
    Root --> Metadata["Package Metadata / Contract"]
    Root --> Runtime["Runtime Implementations"]

    Runtime --> ES["ExtendScript"]
    Runtime --> UXPS["UXP Script"]
    Runtime --> UXPP["UXP Plugin"]
    Runtime --> UXPH["UXP Hybrid Plugin"]

    ES --> ESArtifact[".jsx"]
    UXPS --> UXPSArtifact[".psjs"]
    UXPP --> UXPPArtifact[".ccx"]
    UXPH --> UXPHArtifact[".ccx"]

    ESArtifact --> ESExec["Execute via DoJavaScript"]
    UXPSArtifact --> UXPSExec["UXP Script Invocation"]
    UXPPArtifact --> UXPPInstall["CCD / UPIA Install"]
    UXPHArtifact --> UXPHInstall["CCD / UPIA Install"]

    UXPPInstall --> PluginRuntime["Photoshop UXP Plugin Runtime"]
    UXPHInstall --> PluginRuntime
```

核心原则：

> **Capability 表示“做什么”，Runtime Implementation 表示“如何实现”。**

例如：

```text
photoshop.document.create
```

可以同时存在：

```text
ExtendScript implementation
    └─ create.jsx

UXP Script implementation
    └─ create.psjs
```

但它们共享的是：

* Capability ID
* 输入输出语义
* Error Code
* Metadata Protocol
* 测试语义
* 文档

而不是 Runtime 源码。

---

# 3. Package 模型

统一抽象为：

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

其中：

| Package           | Runtime               | Runtime Artifact | 是否需要安装 |
| ----------------- | --------------------- | ---------------- | ------ |
| ExtendScript      | ExtendScript / ES3    | `.jsx`           | 否      |
| UXP Script        | UXP / V8              | `.psjs`          | 否      |
| UXP Plugin        | UXP / V8              | `.ccx`           | **是**  |
| UXP Hybrid Plugin | UXP / V8 + Native C++ | `.ccx`           | **是**  |

Photoshop 从 23.5 开始支持独立 `.psjs` UXP Script；Adobe 当前文档列出的运行方式包括 `File > Scripts > Browse...`、拖放以及 Photoshop Action，并支持通过 UXP Developer Tool 调试。

Photoshop UXP Plugin 的正式分发 Artifact 为 `.ccx`，Adobe UXP Developer Tool 可以创建该包。

---

# 4. Build、Package、Install 与 Execute

项目必须严格区分不同生命周期操作。

```mermaid
flowchart LR
    Source["Source"]
    Build["Build"]
    Artifact["Artifact"]

    Source --> Build --> Artifact

    Artifact --> Script{"Script?"}
    Artifact --> Plugin{"Plugin?"}

    Script -->|Yes| Execute["Execute"]
    Execute --> Photoshop1["Photoshop Runtime"]

    Plugin -->|Yes| Install["Install"]
    Install --> Installed["Installed Plugin"]
    Installed --> Load["Photoshop Load"]
    Load --> Photoshop2["UXP Plugin Runtime"]
```

## 4.1 Build

将开发源码转换为 Runtime 或 Distribution Artifact。

例如：

```text
ExtendScript source
    → .jsx

TypeScript UXP Script
    → .psjs

TypeScript UXP Plugin
    → Plugin Runtime Files
```

---

## 4.2 Package

将 Plugin Runtime Files 创建为正式插件安装包：

```text
UXP Plugin Files
    ↓
UXP Developer Tool
    ↓
.ccx
```

Adobe 当前 Photoshop UXP 文档明确将 `.ccx` 定义为插件分发格式，并提供 UXP Developer Tool 的 Package 功能。

---

## 4.3 Install

仅 Plugin 进入 Install Lifecycle：

```text
.ccx
    ↓
Creative Cloud Desktop
        or
Unified Plugin Installer Agent
    ↓
Installed Plugin
```

Adobe Creative Cloud Desktop 可以处理 `.ccx` 安装；Adobe 的 UXP Plugin 管理文档同时说明 Creative Cloud Desktop 底层使用 Unified Plugin Installer Agent（UPIA）管理 UXP Plugin，UPIA 提供 install、remove 和 list 等命令。

---

## 4.4 Execute

Script Artifact 可以直接进入相应 Script Runtime。

本项目当前 ExtendScript 外部执行链：

```text
External Caller
    ↓
Photoshop Automation / COM
    ↓
DoJavaScript
    ↓
.jsx
    ↓
ExtendScript Runtime
```

这是：

> **Script Execution**

而不是 Plugin Installation。

---

# 5. 特别约束：`DoJavaScript` 与 UPIA 必须严格区分

```mermaid
flowchart TB
    Caller["External Automation"]

    Caller --> ES["ExtendScript Path"]
    Caller --> Plugin["UXP Plugin Path"]

    ES --> JSX["Resolve .jsx"]
    JSX --> DoJS["Photoshop DoJavaScript"]
    DoJS --> ESRuntime["ExtendScript Runtime"]

    Plugin --> CCX["Resolve .ccx"]
    CCX --> UPIA["CCD / UPIA Install"]
    UPIA --> Installed["Installed Plugin"]
    Installed --> PS["Photoshop"]
    PS --> UXPRuntime["UXP Plugin Runtime"]
```

必须明确：

```text
DoJavaScript
    = Execute Script

UPIA /install
    = Install Plugin
```

两者不是同一种 Domain Operation。

因此禁止设计：

```text
IPhotoshopExecutor
├─ ExecuteJsx(...)
└─ InstallCcx(...)
```

推荐分离为：

```text
IScriptExecutor
IPluginInstaller
IPluginRegistry
```

其中：

```text
IScriptExecutor
    └─ ExtendScriptExecutor
        └─ DoJavaScript

IPluginInstaller
    └─ UxpPluginInstaller
        └─ CCD / UPIA

IPluginRegistry
    └─ Query installed plugin state
```

UPIA 当前公开命令主要负责 Plugin 的 install、remove 和 list，并不是用于执行 UXP Plugin Command。

---

# 6. UXP Script 与 `DoJavaScript`

UXP Script 使用 `.psjs` 文件，并在 UXP Runtime 中运行。Adobe 当前 Photoshop UXP Scripting 文档列出的执行入口包括：

* `File > Scripts > Browse...`
* Drag & Drop
* Photoshop Action
* UXP Developer Tool Debug

截至当前公开 Photoshop UXP Scripting 文档，并没有定义与现有 ExtendScript Automation / COM `DoJavaScript` 等价的第三方外部程序 `.psjs` 直接执行接口。

因此本项目必须认为：

```text
ExtendScript external execution
    ≠
UXP Script invocation
```

禁止假设：

```text
DoJavaScript("foo.psjs")
```

或者假设存在未经 Adobe 正式定义的：

```text
DoUxpJavaScript(...)
```

因此外部调用层预留：

```text
IUxpScriptExecutor
```

是允许的，但在确认正式、稳定并受支持的外部调用机制之前：

> **不得提供伪实现，也不得把 `.psjs` 透明替换为 `.jsx` 的执行路径。**

---

# 7. UXP Plugin 与 `.ccx`

UXP Plugin 属于 Plugin Lifecycle，而不是 Script Lifecycle。

```mermaid
flowchart LR
    Source["TS / JS Source"]
    Build["Build"]
    Files["Plugin Runtime Files"]
    UDT["UXP Developer Tool"]
    CCX[".ccx"]
    Installer["CCD / UPIA"]
    Installed["Installed Plugin"]
    Host["Photoshop"]
    Runtime["UXP Runtime"]

    Source --> Build --> Files --> UDT --> CCX
    CCX --> Installer --> Installed --> Host --> Runtime
```

`.ccx` 是：

> **Installable Plugin Package**

而不是：

> **Executable Script**

Adobe Photoshop UXP Plugin 使用根目录中的 `manifest.json` 描述 Plugin，包括 ID、Version、Host、Entrypoints 和 Permissions 等信息。Manifest v5 是当前 UXP Manifest 功能体系，并提供新的 Permissions Model 等能力。

---

# 8. UXP Hybrid Plugin

UXP Hybrid Plugin 表示：

```text
UXP Plugin
    +
Native C++
```

而不是：

```text
UXP
    +
ExtendScript
```

Adobe 将 UXP Hybrid Plugin 定义为 UXP Plugin 与 C++ Native Library 的组合，并用于高性能计算、已有 Native Pipeline 集成以及其他 Native Library 能力。

因此：

```mermaid
flowchart LR
    JS["UXP JS / TS"]
    CPP["Native C++"]

    JS --> Build["Hybrid Build"]
    CPP --> Build

    Build --> Plugin["Hybrid Plugin"]
    Plugin --> CCX[".ccx"]
    CCX --> Install["CCD / UPIA"]
    Install --> Photoshop["Photoshop UXP Runtime"]
```

Hybrid Plugin 仍然使用 Plugin Installation Lifecycle。

---

# 9. 项目结构

```text
photoshop/
├─ README.md
│
├─ docs/
│  ├─ architecture/
│  ├─ contracts/
│  ├─ migration/
│  └─ runtimes/
│
├─ schemas/
│  ├─ package-metadata.schema.json
│  └─ contracts/
│     ├─ request.schema.json
│     └─ result.schema.json
│
├─ tools/
│  ├─ build.py
│  └─ validate.py
│
├─ extendscript/
│  ├─ README.md
│  │
│  ├─ src/
│  │  ├─ _shared/
│  │  │  ├─ core/
│  │  │  │  └─ *.jsxinc
│  │  │  └─ photoshop/
│  │  │     └─ *.jsxinc
│  │  │
│  │  ├─ <group>/
│  │  │  ├─ _shared/
│  │  │  │  └─ *.jsxinc
│  │  │  │
│  │  │  ├─ <package_name_1>/
│  │  │  │  ├─ <package_name_1>.jsx
│  │  │  │  ├─ package.metadata.json
│  │  │  │  └─ lib/
│  │  │  │     └─ *.jsxinc
│  │  │  │
│  │  │  └─ <package_name_2>/
│  │  │     ├─ <package_name_2>.jsx
│  │  │     └─ package.metadata.json
│  │  │
│  │  └─ ...
│  │
│  ├─ typings/
│  │  ├─ extendscript.d.ts
│  │  └─ photoshop.d.ts
│  │
│  ├─ tools/
│  │  └─ build.py
│  │
│  ├─ tests/
│  │
│  └─ dist/
│     └─ <group>/
│        └─ <package_name>/
│           ├─ <package_name>.jsx
│           └─ package.metadata.json
│
└─ uxp/
   ├─ README.md
   │
   ├─ scripts/
   │  ├─ src/
   │  │  └─ <group>/
   │  │     └─ <package_name>/
   │  │        ├─ <package_name>.ts
   │  │        └─ package.metadata.json
   │  │
   │  ├─ tests/
   │  │
   │  └─ dist/
   │     └─ <group>/
   │        └─ <package_name>/
   │           ├─ <package_name>.psjs
   │           └─ package.metadata.json
   │
   ├─ plugins/
   │  └─ <plugin_name>/
   │     ├─ package.metadata.json
   │     ├─ manifest.json
   │     ├─ package.json
   │     ├─ tsconfig.json
   │     ├─ src/
   │     ├─ tests/
   │     ├─ build/
   │     └─ dist/
   │        ├─ <plugin_name>.ccx
   │        └─ package.metadata.json
   │
   └─ hybrid/
      └─ <plugin_name>/
         ├─ package.metadata.json
         ├─ manifest.json
         ├─ package.json
         ├─ src/
         │  ├─ uxp/
         │  └─ native/
         ├─ tests/
         ├─ build/
         └─ dist/
            ├─ <plugin_name>.ccx
            └─ package.metadata.json
```

如果当前没有 UXP Hybrid Plugin 实际需求，可以暂不创建：

```text
uxp/hybrid/
```

待出现 Native C++ 需求时再增加。

---

# 10. Metadata 文件职责

本项目使用三种不同 JSON 文件，必须明确区分。

| 文件                      | 所属体系          | 职责                                       |
| ----------------------- | ------------- | ---------------------------------------- |
| `package.metadata.json` | 本项目           | Automation Package / Capability Metadata |
| `package.json`          | npm / Node.js | JavaScript / TypeScript Build Toolchain  |
| `manifest.json`         | Adobe UXP     | UXP Plugin Runtime Manifest              |

因此：

```mermaid
flowchart LR
    Metadata["package.metadata.json"]
    NPM["package.json"]
    Manifest["manifest.json"]

    Metadata --> Framework["Automation Framework"]
    NPM --> Toolchain["Node / TypeScript Toolchain"]
    Manifest --> Adobe["Adobe UXP Runtime"]
```

## 10.1 `package.metadata.json`

用于描述：

* Capability ID
* Package Version
* Runtime Type
* Runtime Entry
* Host Compatibility
* Localized Display Metadata
* Automation Framework 所需的信息

Photoshop 本身不会读取该文件。

---

## 10.2 `package.json`

仅属于 npm / Node / TypeScript Toolchain。

例如：

```json
{
    "private": true,
    "scripts": {
        "build": "..."
    },
    "devDependencies": {}
}
```

不得将 Automation Package Metadata 塞入 npm `package.json`。

---

## 10.3 `manifest.json`

仅属于 Adobe UXP Plugin Runtime。

Adobe 要求 UXP Plugin 根目录包含 `manifest.json`，其中描述 Plugin Runtime 所需的信息。

不得使用：

```text
package.metadata.json
```

替代 Adobe：

```text
manifest.json
```

---

# 11. Automation Package 最小结构

## 11.1 ExtendScript

```text
<package_name>/
├─ <package_name>.jsx
└─ package.metadata.json
```

---

## 11.2 UXP Script

最终交付：

```text
<package_name>/
├─ <package_name>.psjs
└─ package.metadata.json
```

UXP Script 不需要 UXP Plugin `manifest.json`。Adobe 当前明确说明 standalone UXP Script 可以在没有 Plugin Manifest Setup 的情况下运行。

---

## 11.3 UXP Plugin Source

```text
<plugin_name>/
├─ package.metadata.json
├─ manifest.json
├─ package.json
├─ tsconfig.json
└─ src/
```

---

## 11.4 UXP Plugin Distribution

```text
<plugin_name>/
├─ <plugin_name>.ccx
└─ package.metadata.json
```

其中：

```text
.ccx
    = Adobe Install Artifact

package.metadata.json
    = Automation Framework Sidecar Metadata
```

外部 Package Manager 不应通过解包 `.ccx` 才能获取本项目自己的基础 Package Metadata。

---

# 12. `package.metadata.json`

## 12.1 ExtendScript 示例

```json
{
    "schemaVersion": 1,
    "id": "photoshop.document.create",
    "version": "1.0.0",
    "runtime": {
        "type": "extendscript",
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

---

## 12.2 UXP Script 示例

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

Photoshop standalone UXP Scripting 从 Photoshop 23.5 开始提供 `.psjs` 支持。

---

## 12.3 UXP Plugin 示例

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

UXP Plugin 的 Host Compatibility、Permissions、Entrypoints 和 Adobe Plugin ID 仍然由：

```text
manifest.json
```

定义。

`package.metadata.json` 不应复制 Adobe Manifest 的完整 Runtime 配置。

---

## 12.4 UXP Hybrid Plugin 示例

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

---

# 13. Metadata 字段定义

## `schemaVersion`

```json
{
    "schemaVersion": 1
}
```

表示：

```text
package.metadata.json
```

本身的 Schema Version。

它与 Automation Package Version 独立。

---

## `id`

```json
{
    "id": "photoshop.document.create"
}
```

表示稳定的 Capability ID。

推荐格式：

```text
photoshop.<group>.<capability>
```

例如：

```text
photoshop.document.create
photoshop.document.save
photoshop.layer.create
photoshop.layer.remove
photoshop.export.texture
```

Capability ID 表示：

> **该功能是什么**

而不是：

> **使用哪种 Runtime 实现**

因此允许：

```mermaid
flowchart TB
    Capability["photoshop.document.create"]

    Capability --> ES["ExtendScript Implementation"]
    Capability --> UXP["UXP Script Implementation"]

    ES --> JSX["create.jsx"]
    UXP --> PSJS["create.psjs"]
```

同一 Runtime 下：

```text
(id, runtime.type)
```

必须唯一。

---

## `version`

```json
{
    "version": "1.0.0"
}
```

表示当前 Runtime Implementation / Package Version。

项目使用：

```text
MAJOR.MINOR.PATCH
```

形式。

对于 UXP Plugin：

```text
package.metadata.json.version
```

原则上必须与：

```text
manifest.json.version
```

保持一致，由 Build Validation 校验。

---

## `runtime.type`

当前定义：

```text
extendscript
uxp-script
uxp-plugin
uxp-hybrid
```

---

## `runtime.entry`

仅 Script Package 使用：

```json
{
    "runtime": {
        "type": "extendscript",
        "entry": "create.jsx"
    }
}
```

或者：

```json
{
    "runtime": {
        "type": "uxp-script",
        "entry": "create.psjs"
    }
}
```

`entry` 相对于最终 Package Root。

调用器不得通过：

```text
目录名 == 文件名
```

自行推断入口。

目录名和入口名一致只是项目命名约定。

---

## `runtime.manifest`

Plugin Package 使用：

```json
{
    "runtime": {
        "type": "uxp-plugin",
        "manifest": "manifest.json"
    }
}
```

表示对应 Adobe Runtime Manifest。

---

## `host`

Script Package 使用：

```json
{
    "host": {
        "application": "photoshop",
        "minVersion": "24.0"
    }
}
```

可选：

```json
{
    "host": {
        "application": "photoshop",
        "minVersion": "24.0",
        "maxVersion": "27.99"
    }
}
```

未声明：

```text
maxVersion
```

只表示 Metadata 没有定义最高兼容版本。

不代表：

> 已经验证全部未来 Photoshop Version。

对于 UXP Plugin，Adobe `manifest.json.host` 是 Host Runtime Compatibility 的正式来源，本项目 Metadata 原则上不重复定义该字段。

---

## `testedVersions`

如果需要记录实际 Host 验证结果，可以扩展：

```json
{
    "testedVersions": [
        "24.0",
        "25.0",
        "26.0"
    ]
}
```

必须区分：

```text
Compatibility
    ≠
Test Coverage
```

---

## `displayName`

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

本项目统一使用：

```text
en-US
zh-CN
zh-TW
ja-JP
```

形式的 Locale Key。

推荐 Fallback：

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

---

# 14. Group

`<group>` 只承担逻辑分类职责。

例如：

```text
document/
layer/
selection/
channel/
color/
export/
```

结构：

```text
document/
├─ create/
├─ save/
└─ close/
```

对应：

```text
photoshop.document.create
photoshop.document.save
photoshop.document.close
```

物理路径不是稳定身份。

Package 的稳定身份必须读取：

```text
package.metadata.json.id
```

---

# 15. 命名规范

Group、Package 和 Runtime Entry 推荐使用：

```text
snake_case
```

例如：

```text
document/
create_document/
export_texture/
convert_color_space/
```

推荐：

```text
create_document/
├─ create_document.jsx
└─ package.metadata.json
```

但 Loader 必须读取：

```json
{
    "runtime": {
        "entry": "create_document.jsx"
    }
}
```

不得自行推导。

---

# 16. ExtendScript 开发模型

ExtendScript 使用 ES3 兼容语法。

Adobe 当前官方 UXP Migration 文档明确将 ExtendScript 描述为非常旧的 ES3 JavaScript Runtime。

源码原则上禁止直接依赖：

```text
let
const
arrow function
class
Promise
async / await
ES Module
Node.js API
Browser DOM
UXP API
```

必须遵循：

```text
IDE Supported
    ≠
ExtendScript Runtime Supported
```

---

# 17. ExtendScript Toolchain

```mermaid
flowchart LR
    VS["VS Code"]
    Typings[".d.ts"]
    Debugger["ExtendScript Debugger"]
    Source["Native ES3 JSX"]
    Python["Python Builder"]
    Dist["dist"]
    Photoshop["Photoshop"]

    Typings --> VS
    Source --> VS
    VS --> Debugger --> Photoshop

    Source --> Python --> Dist
```

职责：

| Tool                  | 职责                                |
| --------------------- | --------------------------------- |
| VS Code               | 编辑                                |
| `.d.ts`               | IDE 类型信息                          |
| ExtendScript Debugger | Photoshop Host 调试                 |
| Python                | Build / Validate / Package / Test |
| JSX                   | Photoshop 实际 Runtime Code         |

`.d.ts` 不参与 Runtime Build。

Python 不属于 Photoshop Runtime。

最终 ExtendScript Package 不依赖：

```text
Python
Poetry
pip
Node.js
npm
TypeScript
```

---

# 18. ExtendScript Build Pipeline

```mermaid
flowchart TD
    Discover["Discover Packages"]
    Structure["Validate Structure"]
    Metadata["Validate package.metadata.json"]
    Policy["Validate ES3 Policy"]
    Includes["Resolve .jsxinc"]
    Bundle["Bundle JSX"]
    Output["Generate dist"]
    Verify["Validate Output"]

    Discover --> Structure
    Structure --> Metadata
    Metadata --> Policy
    Policy --> Includes
    Includes --> Bundle
    Bundle --> Output
    Output --> Verify
```

开发源码可以使用：

```text
.jsxinc
```

进行内部模块化。

例如：

```text
src/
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

Build 后推荐得到 Self-contained：

```text
dist/
└─ document/
   └─ create/
      ├─ create.jsx
      └─ package.metadata.json
```

最终 Artifact 不应依赖源码树中的：

```text
_shared/
lib/
typings/
```

相对路径。

---

# 19. ExtendScript Execute Pipeline

```mermaid
sequenceDiagram
    participant Caller as External Caller
    participant Catalog as Package Catalog
    participant Executor as ExtendScriptExecutor
    participant PS as Photoshop COM
    participant ES as ExtendScript Runtime

    Caller->>Catalog: Resolve Capability ID
    Catalog-->>Caller: package.metadata.json
    Caller->>Executor: Execute(package, arguments)
    Executor->>Executor: Validate Runtime / Host / Entry
    Executor->>PS: DoJavaScript(...)
    PS->>ES: Execute JSX
    ES-->>PS: Serialized Result
    PS-->>Executor: Result
    Executor-->>Caller: Execution Result
```

ExtendScript 在本项目中属于：

```text
DIRECT SCRIPT EXECUTION
```

没有 Plugin Install 阶段。

---

# 20. UXP Script 开发模型

UXP Script 使用现代 UXP JavaScript Runtime。

Adobe 当前文档说明 UXP 使用 V8 JavaScript Engine，并且 standalone Photoshop Script 使用 `.psjs` 扩展名。

推荐开发栈：

```text
VS Code
TypeScript
Node.js Toolchain
UXP Developer Tool
```

最终 Runtime Artifact 必须是：

```text
.psjs
```

TypeScript 仅属于开发源码和 Build Toolchain。

---

# 21. UXP Script Build Pipeline

```mermaid
flowchart LR
    TS["TypeScript / Modern JS"]
    Check["Type Check"]
    Bundle["Bundle / Transform"]
    PSJS[".psjs"]
    Metadata["package.metadata.json"]
    Dist["UXP Script Package"]

    TS --> Check --> Bundle --> PSJS
    PSJS --> Dist
    Metadata --> Dist
```

最终：

```text
dist/
└─ document/
   └─ create/
      ├─ create.psjs
      └─ package.metadata.json
```

UXP Script 不经过：

```text
.ccx
CCD Install
UPIA Install
```

---

# 22. UXP Plugin Toolchain

推荐：

```mermaid
flowchart LR
    VS["VS Code"]
    TS["TypeScript"]
    Node["Node Toolchain"]
    Manifest["Adobe manifest.json"]
    Build["Plugin Build"]
    UDT["UXP Developer Tool"]
    CCX[".ccx"]

    VS --> TS
    TS --> Node --> Build
    Manifest --> Build
    Build --> UDT --> CCX
```

Adobe UXP Developer Tool 当前用于创建、加载、调试和打包 UXP Plugin。

新 UXP Plugin 原则上优先使用：

```json
{
    "manifestVersion": 5
}
```

除非目标 Photoshop Compatibility 要求使用其他 Manifest Version。Manifest v5 的完整功能需要相应版本的 Photoshop / UXP Host 支持。

---

# 23. UXP Plugin Install Pipeline

```mermaid
sequenceDiagram
    participant Manager as Plugin Manager
    participant UPIA as CCD / UPIA
    participant Registry as Adobe Plugin Registry
    participant PS as Photoshop
    participant UXP as UXP Runtime

    Manager->>UPIA: Install .ccx
    UPIA->>Registry: Register Plugin
    Registry-->>UPIA: Install Result
    UPIA-->>Manager: Success / Failure

    PS->>Registry: Discover Installed Plugin
    Registry-->>PS: Plugin
    PS->>UXP: Load Plugin
```

注意：

```text
UPIA Install Success
    ≠
Plugin Command Executed
```

UPIA 只负责 Plugin Management。

---

# 24. UPIA

Windows 命令形式：

```powershell
UnifiedPluginInstallerAgent.exe /install "C:\path\plugin.ccx"
```

其他管理操作包括：

```powershell
UnifiedPluginInstallerAgent.exe /remove "<plugin-id>"
UnifiedPluginInstallerAgent.exe /list all
```

Adobe 当前 UXP Plugin 安装文档列出了 Windows `/install`、`/remove` 和 `/list` 等命令。

代码不得硬编码 UPIA 安装位置。

UPIA Location 应通过：

```text
Environment Detection
Configuration
Adobe Installation Discovery
```

获得。

---

# 25. External Integration Architecture

```mermaid
flowchart TB
    Caller["External Application"]

    Catalog["IPackageCatalog"]
    Resolver["ICapabilityResolver"]

    Caller --> Catalog
    Caller --> Resolver

    Resolver --> ES["ExtendScriptExecutor"]
    Resolver -. "Reserved / TBD" .-> UXPS["UxpScriptExecutor"]

    Caller --> Installer["IPluginInstaller"]
    Caller --> Registry["IPluginRegistry"]

    ES --> DoJS["Photoshop COM / DoJavaScript"]
    DoJS --> PhotoshopES["ExtendScript Runtime"]

    Installer --> UPIA["CCD / UPIA"]
    UPIA --> Installed["Installed UXP Plugin"]

    Registry --> Installed
    Installed --> PhotoshopUXP["Photoshop UXP Runtime"]
```

推荐职责：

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

选择 Package Implementation。

### `IScriptExecutor`

只负责：

```text
Execute Script
```

当前：

```text
ExtendScriptExecutor
```

是正式 Implementation。

### `IPluginInstaller`

只负责：

```text
Install
Remove
```

UXP Plugin。

### `IPluginRegistry`

负责：

```text
List
Query Installation State
Version Detection
```

---

# 26. Runtime Resolution

同一 Capability 可以拥有多个 Runtime Implementation：

```mermaid
flowchart TD
    Request["photoshop.document.create"]
    Resolver["Capability Resolver"]

    Request --> Resolver

    Resolver --> ESCheck{"External direct execution required?"}
    ESCheck -->|Yes| ES["ExtendScript"]
    ES --> JSX["create.jsx"]
    JSX --> DoJS["DoJavaScript"]

    ESCheck -->|No| UXPCheck{"Supported UXP invocation available?"}
    UXPCheck -->|Yes| UXP["UXP Script"]
    UXP --> PSJS["create.psjs"]

    UXPCheck -->|No| Unsupported["No compatible runtime"]
```

在 UXP Script 的正式外部自动调用渠道尚未确定之前：

> 不进行 ExtendScript → UXP Script 的透明 Runtime 自动切换。

---

# 27. Script Execution Contract

所有可由外部系统直接执行的 Script 应遵守统一输入输出协议。

```mermaid
sequenceDiagram
    participant Caller
    participant Script
    participant Photoshop

    Caller->>Script: Arguments
    Script->>Photoshop: Perform Operation
    Photoshop-->>Script: Operation Result
    Script-->>Caller: Serialized Result
```

成功示例：

```json
{
    "success": true,
    "data": {},
    "error": null
}
```

失败示例：

```json
{
    "success": false,
    "data": null,
    "error": {
        "code": "DOCUMENT_NOT_FOUND",
        "message": "No active document."
    }
}
```

禁止不同 Script 自行定义完全不同的返回协议。

---

# 28. Non-interactive Script

外部自动化 Script 默认必须支持：

```text
Non-interactive Execution
```

原则上不得将以下 UI 调用作为正常控制流：

```text
alert()
confirm()
prompt()
```

如果某 Package 必须允许用户交互，应在后续 Metadata Schema 中显式声明：

```json
{
    "interactive": true
}
```

否则默认为：

```json
{
    "interactive": false
}
```

---

# 29. Photoshop UXP 异步与 Modal Boundary

UXP 与 ExtendScript 的一个重要差异是执行模型。

Adobe 当前 Photoshop UXP API 要求会修改 Photoshop Document 或 Application State 的操作在适用场景中进入 `executeAsModal`，并使用异步 JavaScript 模型。

因此迁移时不能把：

```text
ExtendScript synchronous DOM call
```

机械翻译为：

```text
UXP DOM call
```

而应重新评估：

```text
async / await
executeAsModal
batchPlay
UXP DOM
Permission
Lifecycle
```

等 Runtime 约束。

---

# 30. ExtendScript → UXP Migration

迁移原则：

> **Reuse Contract, not Runtime Code.**

```mermaid
flowchart TB
    Capability["Capability Specification"]

    Capability --> Contract["Request / Result Contract"]
    Capability --> Errors["Error Codes"]
    Capability --> Tests["Behavior Tests"]

    Contract --> ES["ExtendScript Implementation"]
    Contract --> UXP["UXP Implementation"]

    ES --> JSX[".jsx"]
    UXP --> PSJS[".psjs"]
```

可以共享：

```text
Capability ID
Request Schema
Result Schema
Error Code
Functional Semantics
Test Cases
Documentation
```

不应直接共享：

```text
Photoshop DOM implementation
File API
Runtime globals
Module System
Async Model
UI Code
Execution Mechanism
```

---

# 31. Forward Compatibility

本项目中的 **UXP 前向兼容** 表示：

> 当前架构允许同一个 Photoshop Capability 在未来新增 UXP Implementation，而无需重新定义 Capability Identity、Package Protocol 和业务语义。

它不表示：

```text
ExtendScript source
    → automatically compile
    → UXP source
```

也不表示：

```text
DoJavaScript
```

可以执行：

```text
.psjs
.ccx
```

更不表示：

```text
.ccx
```

是一个 Script Artifact。

---

# 32. Validation

Build 前必须至少验证：

```text
Package Directory
package.metadata.json
schemaVersion
Capability ID
Runtime Type
Runtime Entry / Manifest
Package Version
Host Compatibility
Duplicate Runtime Implementation
Localization
Output Structure
```

对于 UXP Plugin：

```text
package.metadata.json.version
```

与：

```text
manifest.json.version
```

必须保持一致。

对于 Script：

```text
runtime.entry
```

必须在最终 Distribution Package 中存在。

---

# 33. Testing

测试分为四层：

```mermaid
flowchart LR
    Schema["Schema Tests"]
    Build["Build Tests"]
    Contract["Contract Tests"]
    Host["Photoshop Host Tests"]

    Schema --> Build --> Contract --> Host
```

### Schema Test

验证：

```text
package.metadata.json
manifest.json
Request / Result Schema
```

### Build Test

验证：

```text
Source
    →
Expected Distribution Layout
```

### Contract Test

验证：

```text
Arguments
Result
Errors
Serialization
```

### Photoshop Host Test

在实际 Photoshop Version 中执行 Runtime Artifact。

Host Test 是 Runtime Compatibility 的最终依据。

---

# 34. `dist/`

`dist/` 是正式 Distribution Output。

原则：

```text
Source of Truth
    = src/

Build Result
    = dist/
```

禁止直接修改：

```text
dist/
```

任何修改都必须回到源码后重新 Build。

---

# 35. Artifact 规则

## ExtendScript

```text
dist/
└─ <group>/
   └─ <package>/
      ├─ <package>.jsx
      └─ package.metadata.json
```

## UXP Script

```text
dist/
└─ <group>/
   └─ <package>/
      ├─ <package>.psjs
      └─ package.metadata.json
```

## UXP Plugin

```text
dist/
└─ <package>/
   ├─ <package>.ccx
   └─ package.metadata.json
```

## UXP Hybrid Plugin

```text
dist/
└─ <package>/
   ├─ <package>.ccx
   └─ package.metadata.json
```

---

# 36. 最终生命周期总结

```mermaid
flowchart TB
    Source["Source"]

    Source --> ESBuild["ExtendScript Build"]
    Source --> UXPSBuild["UXP Script Build"]
    Source --> UXPPBuild["UXP Plugin Build"]
    Source --> UXPHBuild["UXP Hybrid Build"]

    ESBuild --> JSX[".jsx"]
    UXPSBuild --> PSJS[".psjs"]
    UXPPBuild --> CCX1[".ccx"]
    UXPHBuild --> CCX2[".ccx"]

    JSX --> DoJS["DoJavaScript"]
    DoJS --> ESRuntime["ExtendScript Runtime"]

    PSJS --> ScriptInvoke["Photoshop-supported UXP Script Invocation"]
    ScriptInvoke --> UXPSRuntime["UXP Script Runtime"]

    CCX1 --> Install1["CCD / UPIA"]
    CCX2 --> Install2["CCD / UPIA"]

    Install1 --> Plugin["Installed UXP Plugin"]
    Install2 --> Hybrid["Installed Hybrid Plugin"]

    Plugin --> UXPRuntime["Photoshop UXP Runtime"]
    Hybrid --> UXPRuntime
```

---

# 37. 核心规则

```text
.jsx
    → Script Artifact
    → Execute
    → DoJavaScript

.psjs
    → UXP Script Artifact
    → Photoshop-supported Script Invocation

.ccx
    → Plugin Installation Artifact
    → CCD / UPIA Install
    → Photoshop loads installed Plugin
```

必须始终保持：

```text
Build
    ≠
Install
    ≠
Execute
```

并且：

```text
DoJavaScript
    ≠
UPIA /install
```

---

# 38. 设计原则

1. ExtendScript 与 UXP Runtime 源码隔离。
2. ExtendScript 与 UXP 使用独立 Build Pipeline。
3. Capability 与 Runtime Implementation 分离。
4. `package.metadata.json` 是 Automation Framework 的 Package Metadata。
5. npm `package.json` 只用于 Node / TypeScript Toolchain。
6. Adobe `manifest.json` 只用于 UXP Plugin Runtime。
7. `.jsx` 属于 Script Execution Artifact。
8. `.psjs` 属于 UXP Script Execution Artifact。
9. `.ccx` 属于 Plugin Installation Artifact。
10. `DoJavaScript` 只属于 Script Execution。
11. CCD / UPIA 属于 Plugin Installation / Management。
12. UPIA 不负责执行 Plugin Command。
13. 不得假设 `.psjs` 可以通过 `DoJavaScript` 执行。
14. 不得假设当前存在与 `DoJavaScript` 等价的外部 UXP Script 调用接口。
15. UXP Plugin 必须经过明确的 Plugin Lifecycle。
16. Physical Path 不作为稳定 Package Identity。
17. Capability ID 独立于 Runtime。
18. Runtime Implementation 通过 `(id, runtime.type)` 唯一确定。
19. `dist/` 是 Build Output，不是源码。
20. Script Package 最终应尽可能 Self-contained。
21. Compatibility 与 Tested Version 分别管理。
22. IDE 能识别的 JavaScript 特性不代表对应 Runtime 支持。
23. ExtendScript → UXP 迁移共享 Contract，而不是 Runtime Code。
24. Plugin Runtime Metadata 以 Adobe `manifest.json` 为正式来源。
25. Build、Package、Install、Execute 必须保持明确 Domain Boundary。

---

# 39. Adobe 技术基线

本项目架构基于以下 Adobe 当前公开技术模型：

* ExtendScript 使用 ES3，而 UXP 使用现代 V8 JavaScript Runtime。
* Photoshop UXP standalone Script 使用 `.psjs`，从 Photoshop 23.5 开始提供，并可通过 Photoshop 和 UDT 的受支持入口运行/调试。
* UXP Developer Tool 用于 UXP Plugin 的创建、加载、调试和打包。
* Photoshop UXP Plugin 使用 Adobe `manifest.json`；Manifest v5 提供当前权限和生命周期能力。
* Photoshop UXP Plugin 以 `.ccx` 形式分发。
* Creative Cloud Desktop / UPIA 负责 UXP Plugin 安装与管理，UPIA 提供 install、remove、list 等命令。
* UXP Hybrid Plugin 是 UXP Plugin 与 Native C++ Library 的组合，不是 ExtendScript 与 UXP 的组合。
* Photoshop UXP 中修改 Document/Application State 的代码需要遵循 UXP 的异步及 `executeAsModal` 模型。
