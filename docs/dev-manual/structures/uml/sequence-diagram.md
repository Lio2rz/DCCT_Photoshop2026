# 时序图
<!-- BEGIN: auto-generated -->

下列时序图均为目标交互模型，不表示参与者或接口已经实现。

## ExtendScript Execute Pipeline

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

该路径属于直接 Script Execution，没有 Plugin Install 阶段。图中的 `DoJavaScript(...)` 表示传入脚本文本的调用；
若执行器按文件路径调用，则应使用 `DoJavaScriptFile`，二者不能混淆。

## UXP Plugin 开发 Pipeline（目标设计）

```mermaid
sequenceDiagram
    participant Developer
    participant CLI as TypeScript CLI
    participant UDT as UXP Developer Tool
    participant PS as Photoshop
    participant UXP as UXP Runtime

    Developer->>CLI: Build / Validate development output
    CLI-->>Developer: Runtime Files + diagnostics
    Developer->>UDT: Load Plugin Runtime Files
    UDT->>PS: Load / Debug
    PS->>UXP: Load Plugin
```

根级 CLI 到开发输出与校验为止，不定义 Plugin Installer 或 Registry。需要发布时，由开发者在 UDT 中创建 `.ccx`，
再交给 Creative Cloud Desktop 安装；这两个 Adobe 工具操作不进入仓库自动化接口。

## Script Execution Contract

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

所有可由外部系统直接执行的 Script 计划遵守统一请求、结果与错误协议；Contract 内容见[开发](../../development/development.md)。

<!-- END: auto-generated -->
