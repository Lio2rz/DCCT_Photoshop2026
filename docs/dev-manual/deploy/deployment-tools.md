# 部署工具
<!-- BEGIN: auto-generated -->

> 状态：目标设计。工具调用与发现逻辑尚未实现；命令示例来自经核验的 Adobe 文档。

## UXP Developer Tool

UXP Plugin 的 VS Code、TypeScript、Node、Manifest、UDT 与 `.ccx` 工具链由[工具链](../development/engineering-baseline/toolchain.md)维护；Manifest v5 的字段、能力和版本边界由[配置](../getting-started/configuration.md)维护。

本页只保留部署阶段对 UDT 的区分：开发期 UDT `Load` / `Debug` 与发行期 `.ccx` `Install` 不是同一操作。Adobe 对 UDT 创建、加载、调试和打包能力的依据为 `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/devtool/index.md#L4-L4`。

## Creative Cloud Desktop 与 UPIA

目标安装流程：

```mermaid
sequenceDiagram
    participant Manager as Plugin Manager
    participant Installer as CCD / UPIA
    participant State as Project Plugin State
    participant PS as Photoshop
    participant UXP as UXP Runtime

    Manager->>Installer: Install .ccx
    Installer-->>Manager: Success / Failure
    Manager->>State: Refresh installed state
    PS->>UXP: Load installed Plugin
```

`Project Plugin State` 是项目抽象；流程图不声明 Adobe 存在可直接调用的公开 Registry API。

Windows 安装命令：

```powershell
UnifiedPluginInstallerAgent.exe /install "C:\path\plugin.ccx"
```

其他管理操作：

```powershell
UnifiedPluginInstallerAgent.exe /remove "<Plugin_Name>"
UnifiedPluginInstallerAgent.exe /list all
```

`/remove` 的参数按 Adobe 当前帮助文档写作 `Plugin_Name`，不能写成未经证实的 `<plugin-id>`。依据：

- [Adobe：安装插件](https://helpx.adobe.com/creative-cloud/apps/integration-with-other-apps/manage-plugins/install-plugins-using-upia-tool.html)
- [Adobe：卸载插件](https://helpx.adobe.com/creative-cloud/apps/integration-with-other-apps/manage-plugins/uninstall-plugins-using-upia-tool.html)
- [Adobe：列举插件](https://helpx.adobe.com/creative-cloud/apps/integration-with-other-apps/manage-plugins/list-plugins-using-upia-tool.html)

代码不得硬编码 UPIA 安装位置。目标实现应通过：

```text
Environment Detection
Configuration
Adobe Installation Discovery
```

获得位置，并在缺失、版本不兼容或权限不足时返回可诊断错误。

<!-- README source: L1424-L1517 -->
<!-- END: auto-generated -->
