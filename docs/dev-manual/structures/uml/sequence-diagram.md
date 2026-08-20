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

## UXP Plugin Install Pipeline（目标设计）

```mermaid
sequenceDiagram
    participant Manager as Plugin Manager
    participant UPIA as CCD / UPIA
    participant Registry as Project Plugin Registry（目标设计）
    participant PS as Photoshop
    participant UXP as UXP Runtime

    Manager->>UPIA: Install .ccx
    UPIA-->>Manager: Success / Failure

    Manager->>Registry: Refresh installation state
    Registry->>UPIA: List / query installed Plugins
    UPIA-->>Registry: Installation state
    Registry-->>Manager: Project-visible state

    PS->>PS: Discover Installed Plugin
    PS->>UXP: Load Plugin
```

图中的 `Project Plugin Registry` 是项目定义的目标设计角色，用于查询并呈现项目可见的 Plugin 安装状态；
它不是 Adobe 产品组件名称，也不表示 Adobe 提供了同名公共 API。图中的 Registry 与 UPIA 交互同样是目标调用边界，
具体命令、返回结构和刷新策略必须以实现时验证的 Adobe 安装管理接口为准。

目标设计中，UPIA Install Success 只表示安装管理操作完成，不表示 Plugin Command 已执行。
开发期由 UXP Developer Tool 执行的 Load / Debug 也不等同于发行安装。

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
