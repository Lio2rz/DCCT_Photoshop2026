# 部署
<!-- BEGIN: auto-generated -->

> 状态：仓库 CLI 已实现 ExtendScript Build、聚合 ZIP Package 与 Windows 文件 Execute。
> UXP 的构建与执行属于目标设计；Plugin 的 `.ccx` 打包和安装由 Adobe 工具负责，不由仓库 CLI 实现。

## 生命周期总览

完整生命周期图由[部署图](../structures/uml/deployment-diagram.md)维护；本页说明部署操作的输入、输出与边界，
并提供已实现的 ExtendScript 构建、打包流程。首次构建与执行示例见[快速开始](../getting-started/quick-start.md)。

项目必须严格区分四种操作：

| 操作 | 输入 | 输出或结果 | 适用对象 |
|---|---|---|---|
| Build | 开发源码 | Runtime Files 或 Runtime Artifact | 全部 Runtime |
| Package | Runtime Artifact 与 Metadata | ExtendScript 聚合 ZIP、Script Package 目录或 `.ccx` | 全部 Runtime，工具边界不同 |
| Install | `.ccx` | Installed Plugin | UXP Plugin、UXP Hybrid Plugin |
| Execute | Script Artifact 或已加载插件命令 | Runtime Result | `.jsx`、`.psjs` 或已安装插件 |

## Build

### ExtendScript 构建命令

以下命令均在仓库根目录运行，使用 Node.js 24 LTS 和根 `package.json` 固定的 pnpm 版本。
首次使用先安装依赖；工作区检查、类型检查和 Node 测试作为独立检查步骤运行：

```powershell
pnpm install --frozen-lockfile
pnpm check:workspace
pnpm check:types
pnpm test
```

离线校验和构建不需要启动 Photoshop。可以先独立校验，再全量构建：

```powershell
pnpm validate:extendscript
pnpm build:extendscript
```

两个脚本分别等价于 `pnpm cli validate extend_script` 和 `pnpm cli build extend_script`。
`validate` 不写入构建产物；`build` 自带 Package 校验，但不会自动运行上述类型检查和测试。

日常开发可以只构建一个 Package，按路径或 Capability ID 选择，以下两条命令二选一：

```powershell
pnpm cli build extend_script --path example/hello_world
pnpm cli build extend_script --id photoshop.example.hello_world
```

`validate` 同样支持这两种选择器。`--id` 与 `--path` 互斥；`--path` 是相对于 `extend_script/src/`
的 `<group>/<package>` 路径，组名和包名使用 `snake_case`，不应传入 JSX 文件路径或构建目录路径。
不带选择器时处理全部 Package，包括顶层 `example` 组。

### 构建过程与产物

Build 校验 Package 结构、Metadata、include 依赖及 ES3 约束，展开 JSX includes，再写入自包含产物：

```text
extend_script/src/<group>/<package>/
    <entry>.jsx + .jsxinc includes + package.metadata.json + optional rule.json
    ↓ Validate / Bundle
extend_script/build/<group>/<package>/
    <entry>.jsx
    package.metadata.json
    rule.json                 # 仅具有 Rule Manifest 的包
```

入口文件名以 Metadata 的 `runtime.entry` 为准。Metadata 与可选 Rule Manifest 会被规范化序列化；
`.jsxinc` 的内容已并入入口 JSX，不再作为独立文件交付。`extend_script/typings/` 中的 `.d.ts`
仅用于开发期提示和检查，不进入构建或发行产物。

全量 Build 以新产物替换整个 `extend_script/build/`，清理不再对应源码包的旧产物；定向 Build 只替换目标包目录，
保留其他包的构建结果。应修改 `extend_script/src/` 下的源码，构建目录中的手工改动会在重建时被覆盖。
成功输出逐项列出产物路径与 SHA-256；没有 Package 时输出 `No ExtendScript packages found.`，
全量构建目录会更新为空。

### 其他 Runtime 的构建边界

UXP 的目标构建产物如下；这些流程不由当前 ExtendScript CLI 提供：

```text
TypeScript UXP Script
    → .psjs

TypeScript UXP Plugin
    → Plugin Runtime Files
```

## Package

### ExtendScript 发行命令

在仓库根目录运行：

```powershell
pnpm package:extendscript
```

等价命令为 `pnpm cli package extend_script`。Package 只创建一个工作区发行归档，不接受 `--id` 或 `--path`；
传入选择器会以 `CLI_USAGE` 拒绝。它自动依次执行以下步骤，因此无需先手工执行 Build：

1. 全量校验 `extend_script/src/` 中发现的 Package，包括 `example` 组。
2. 全量重新构建并替换 `extend_script/build/`，使用当前源码生成产物。
3. 排除顶层 `example` 组，将其余包的规定产物聚合为一个 ZIP，替换 `extend_script/dist/`。

Package 使用本次构建结果，不会直接压缩手工准备的旧构建目录。即使示例不进入 ZIP，示例校验失败也会阻止打包。
类型检查和 Node 测试仍需独立运行；打包命令不会启动 Photoshop、执行 JSX 或安装插件。

### ZIP 结构与交付内容

发行文件固定为 `extend_script/dist/extend_script.zip`，内部直接保留包的 `<group>/<package>/` 层级：

```text
extend_script/dist/extend_script.zip
└─ <group>/<package>/
   ├─ <entry>.jsx              # 自包含入口
   ├─ package.metadata.json
   └─ rule.json               # 仅具有 Rule Manifest 的包
```

ZIP 内没有额外的 `extend_script/` 或 `build/` 外层目录，仅收录入口 JSX、Metadata 与可选 `rule.json`。
顶层 `example` 组、独立 include 文件、开发期 Typings、Node 依赖和其他源码文件均不进入归档。
这是 ExtendScript 发行 ZIP，不是 `.ccx` 插件安装包；解压后的 JSX 仍需通过相应执行通道运行。

成功信息包含归档路径、收录的 Package 数量和 ZIP 的 SHA-256。构建与归档使用稳定的序列化和 ZIP 时间戳，
相同输入与工具链重复打包应得到相同校验值。可以检查文件并核对 SHA-256：

```powershell
Get-Item -LiteralPath extend_script/dist/extend_script.zip
Get-FileHash -LiteralPath extend_script/dist/extend_script.zip -Algorithm SHA256
```

若工作区为空或只有 `example` 包，命令成功退出并输出 `No distributable ExtendScript packages found.`，
不生成空 ZIP，同时将 `extend_script/dist/` 更新为空，移除旧发行产物。

### 失败处理与退出码

| 情况 | 结果与处理 |
| --- | --- |
| 选择器格式错误、选项冲突或 Package 收到选择器 | `CLI_USAGE`，退出码 2；修正命令后重试，不会开始构建或打包 |
| 源码、Metadata、include 或规则校验失败 | 退出码 1；修复诊断指向的文件，再构建或打包 |
| `BUILD_WRITE` | 构建目录写入失败；检查目录权限和文件占用后重新构建 |
| `PACKAGE_READ` / `PACKAGE_ZIP` / `PACKAGE_WRITE` | 读取构建产物、压缩或写入发行目录失败；处理诊断后重新打包 |
| 完成处理，或没有待处理／可发行包 | 退出码 0；结合成功信息确认是否实际生成了产物 |

校验发生在写入之前，校验失败不会改动已有构建和发行产物。构建目录与发行目录分别采用原子替换；
Package 不是跨两个目录的整体事务，若构建成功但后续打包失败，Build 可能已经更新，旧 ZIP 仍可能存在。
因此不能仅以 ZIP 文件存在判断本次打包成功，应检查命令退出码、成功信息与校验值。

### UXP Plugin Package

UXP Plugin Package 由 UDT 将 Plugin Runtime Files 创建为正式安装包：

```text
UXP Plugin Files
    ↓
UXP Developer Tool
    ↓
.ccx
```

Adobe Photoshop UXP 文档将 `.ccx` 作为插件分发格式，并说明 UXP Developer Tool 的 Package 操作。依据：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/distribution/packaging-your-plugin/index.md#L4-L39`。

## Install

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

`.ccx` 可以通过 Creative Cloud 应用安装。依据：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/distribution/distribution-options/index.md#L17-L17`。

## Execute

Script Artifact 进入对应 Script Runtime，不经过插件安装流程。

仓库已实现的 Windows 文件执行命令为 `pnpm cli execute extend_script --path example/hello_world`，
需先构建对应 Package。`execute` 不会隐式构建，也不要求先生成 ZIP；它通过 Windows PowerShell 和 COM
调用构建后的 JSX 文件。完整操作和构建过期诊断见[快速开始](../getting-started/quick-start.md)。

以下展示 Photoshop Automation 的两种输入形式；当前 `execute` CLI 使用文件路径形式：

```text
External Caller
    ↓
Photoshop Automation / COM
    ↓
Resolve input form
    ├─ JavaScript source string → DoJavaScript
    └─ .jsx file path          → DoJavaScriptFile
    ↓
ExtendScript Runtime
```

`DoJavaScript` 与 `DoJavaScriptFile` 的参数语义依据：`cep-resources@ab5e4e3e53a42fad08e1225a22a991bb1ffe73f6:Documentation/Product specific Documentation/Photoshop Scripting/photoshop-vbs-ref-2020.pdf#p.18`。

这是 Script Execution，而不是 Plugin Installation。

<!-- README source: L160-L259 -->
<!-- END: auto-generated -->
