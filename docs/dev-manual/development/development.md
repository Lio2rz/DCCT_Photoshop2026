# 开发
<!-- BEGIN: auto-generated -->

本页把 README 中的开发生命周期、执行契约和验证要求组织为目标工作流。ExtendScript v1 Metadata Schema
与 Create、Validate、Build、Execute、Package CLI 已实现；Execute 目前仅提供 Windows ExtendScript 文件通道，
Catalog、Resolver、跨平台或 UXP Executor、Installer 和 Registry 尚未实现。

## Capability 优先的开发流程

1. 定义 Capability ID、Arguments、Result、Error Code、Functional Semantics 和 Test Cases。
2. 选择明确的 Runtime Implementation，不共享 Runtime Code。
3. 按[配置](../getting-started/configuration.md)创建源码/构建期 Metadata。
4. 按[工程骨架](engineering-baseline/project-scaffold.md)组织 Runtime Source。
5. 使用对应[工具链](engineering-baseline/toolchain.md)执行 Build。
6. 验证 Metadata、Runtime Entry/Manifest、Host、Localization 和 Output Structure。
7. 执行 Schema、Build、Contract、Photoshop Host 四层测试。
8. Script Package 进入 Execute；Plugin Package 进入 Install、Load。两条生命周期不得混用。

## Build Pipeline

### ExtendScript

```mermaid
flowchart TD
    Discover["Discover Packages"]
    Structure["Validate Structure"]
    Metadata["Validate package.metadata.json"]
    Policy["Validate ES3 Policy"]
    Includes["Resolve .jsxinc"]
    Bundle["Bundle JSX"]
    Build["Generate build JSX + Metadata"]
    Package["Aggregate non-example packages"]
    Output["Generate extend_script.zip"]

    Discover --> Structure
    Structure --> Metadata
    Metadata --> Policy
    Policy --> Includes
    Includes --> Bundle
    Bundle --> Build
    Build --> Package --> Output
```

ExtendScript `build` 在 `extend_script/build/<group>/<package>/` 生成自包含 JSX 与 Sidecar Metadata。独立
`package` 命令始终重新校验并构建，再把非 `example` 组事务式聚合为
`extend_script/dist/extend_script.zip`。聚合打包不接受 `--id` 或 `--path` 选择器；该 ZIP 是 Script 分发包，
不是 `.ccx` 或安装操作。

### UXP Script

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

### UXP Plugin

Plugin 源码先构建为供 UXP Developer Tool 加载和调试的 Runtime Files，仓库工具到开发输出与校验为止。
需要发布时由 UDT 创建 `.ccx`，再由 Creative Cloud Desktop 安装；仓库不实现这两个操作。

## Script Execution Contract

所有可由外部系统直接执行的 Script 应遵守同一输入输出协议。参与方、调用顺序与序列化返回以[时序图中的 Script Execution Contract](../structures/uml/sequence-diagram.md#script-execution-contract)为权威来源；本页保留协议 JSON。

成功示例（README L1662–L1668）：

```json
{
    "success": true,
    "data": {},
    "error": null
}
```

失败示例（README L1672–L1681）：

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

不同 Script 不得自行定义互不兼容的返回协议。未来 `request.schema.json` 与 `result.schema.json` 必须形式化 Arguments、Result、Error 和 Serialization；在文件实际创建前，上述结构仅是协议草案。

## ExtendScript 外部执行

目标执行链必须明确文本 API 与文件 API：

```text
External Caller
    ↓
Package Catalog resolves runtime.entry
    ↓
Script Executor validates Runtime / Host / Entry
    ↓
Option A: read .jsx text → DoJavaScript(scriptText)
Option B: .jsx path → DoJavaScriptFile(filePath)
    ↓
ExtendScript Runtime
    ↓
Serialized Result
```

这是 Script Execution，不是 Plugin Installation。不得把 `.psjs` 或 `.ccx` 送入该路径。

## UXP 开发边界

UXP Script 最终 Artifact 是 `.psjs`，不经过 `.ccx` 或 Creative Cloud Desktop。公开文档未提供等价于
ExtendScript Automation/COM 的第三方外部直接执行接口时，`IUxpScriptExecutor` 只能作为预留接口，
不得提供伪实现。

UXP 实现必须重新评估 async/await、`executeAsModal`、`batchPlay`、UXP DOM、Permissions 和 Lifecycle，不能逐句机械翻译 ExtendScript 同步 DOM 代码。

## Validation

构建前验证项、Plugin Version 一致性和 Script Entry 存在性以[测试中的构建前验证](../tests/tests.md#构建前验证)为权威来源。

## Testing

Schema、Build、Contract 与 Photoshop Host 四层模型及测试记录要求以[测试](../tests/tests.md#四层测试模型)为权威来源。

<!-- END: auto-generated -->
