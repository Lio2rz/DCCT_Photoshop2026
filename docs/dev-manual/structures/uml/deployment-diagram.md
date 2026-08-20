# 部署图
<!-- BEGIN: auto-generated -->

本章集中展示 Build、Package、Install、Execute 与 Load / Runtime 的目标边界。
开发期 UXP Developer Tool 的 Load / Debug 与发行期 `.ccx` Install 是不同操作。

## Artifact 生命周期

```mermaid
flowchart LR
    Source["Source"]
    Build["Build"]
    Artifact["Artifact"]

    Source --> Build --> Artifact

    Artifact --> Script{"Script?"}
    Artifact --> Plugin{"Plugin?"}

    Script -->|Yes| ScriptPackage["Script Package: Artifact + Metadata"]
    ScriptPackage --> Execute["Execute"]
    Execute --> Photoshop1["Photoshop Runtime"]

    Plugin -->|Yes| Install["Install"]
    Install --> Installed["Installed Plugin"]
    Installed --> Load["Photoshop Load"]
    Load --> Photoshop2["UXP Plugin Runtime"]
```

## UXP Plugin 生命周期

```mermaid
flowchart LR
    Source["TS / JS Source"]
    Build["Build"]
    Files["Plugin Runtime Files"]
    UDT["UXP Developer Tool Package"]
    CCX[".ccx"]
    Installer["Creative Cloud Desktop"]
    Installed["Installed Plugin"]
    Host["Photoshop"]
    Runtime["UXP Runtime"]

    Source --> Build --> Files --> UDT --> CCX
    CCX --> Installer --> Installed --> Host --> Runtime
```

`.ccx` 是 Installable Plugin Package，不是 Executable Script。

## UXP Hybrid Plugin 生命周期

```mermaid
flowchart LR
    JS["UXP JS / TS"]
    CPP["Native C++"]

    JS --> Build["Hybrid Build"]
    CPP --> Build

    Build --> Plugin["Hybrid Plugin"]
    Plugin --> CCX[".ccx"]
    CCX --> Install["Creative Cloud Desktop"]
    Install --> Photoshop["Photoshop UXP Runtime"]
```

Hybrid 表示 UXP 与 Native C++ 的组合，不表示 UXP 与 ExtendScript 的组合。

## 最终生命周期汇总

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

    JSX --> DoJS["DoJavaScript / DoJavaScriptFile"]
    DoJS --> ESRuntime["ExtendScript Runtime"]

    PSJS --> ScriptInvoke["Photoshop-supported UXP Script Invocation"]
    ScriptInvoke --> UXPSRuntime["UXP Script Runtime"]

    CCX1 --> Install1["Creative Cloud Desktop"]
    CCX2 --> Install2["Creative Cloud Desktop"]

    Install1 --> Plugin["Installed UXP Plugin"]
    Install2 --> Hybrid["Installed Hybrid Plugin"]

    Plugin --> UXPRuntime["Photoshop UXP Runtime"]
    Hybrid --> UXPRuntime
```

对应操作定义和约束见[部署](../../deploy/deployment.md)与[部署流程](../../deploy/deployment-process.md)。

<!-- END: auto-generated -->
