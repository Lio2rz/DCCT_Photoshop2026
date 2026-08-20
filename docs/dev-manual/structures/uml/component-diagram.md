# 组件图
<!-- BEGIN: auto-generated -->

下列图示分别描述目标总体架构和目标外部集成边界。组件名称是设计角色，不表示对应模块或接口已经实现。

## 总体架构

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

    ESArtifact --> ESExec["Execute via DoJavaScript / DoJavaScriptFile"]
    UXPSArtifact --> UXPSExec["Photoshop-supported UXP Script Invocation"]
    UXPPArtifact --> UXPPInstall["CCD / UPIA Install"]
    UXPHArtifact --> UXPHInstall["CCD / UPIA Install"]

    UXPPInstall --> PluginRuntime["Photoshop UXP Plugin Runtime"]
    UXPHInstall --> PluginRuntime
```

Capability 和 Runtime 的语义见[项目架构](../../overviews/project-architecture.md)。`.psjs` 的节点只表示 Adobe 文档列出的
Photoshop / UDT 支持入口，不表示目标系统已经具备第三方外部自动调用通道。

## External Integration Architecture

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

    ES --> DoJS["Photoshop COM / DoJavaScript or DoJavaScriptFile"]
    DoJS --> PhotoshopES["ExtendScript Runtime"]

    Installer --> UPIA["CCD / UPIA"]
    UPIA --> Installed["Installed UXP Plugin"]

    Registry --> Installed
    Installed --> PhotoshopUXP["Photoshop UXP Runtime"]
```

`UxpScriptExecutor` 只表示预留边界。正式、稳定并受支持的外部调用机制得到确认以前，不能提供伪实现。五个目标接口的完整职责见[模块划分](../module-division.md)。

<!-- END: auto-generated -->
