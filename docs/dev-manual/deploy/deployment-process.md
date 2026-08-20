# 部署流程
<!-- BEGIN: auto-generated -->

> 状态：目标设计。流程图表达期望的生命周期和边界，不表示流水线、执行器或插件管理组件已实现。

完整的四 Runtime 生命周期图由[部署图](../structures/uml/deployment-diagram.md)维护。本页是 Build、Package、Install、Load 与 Execute 处理规则的权威说明。

## 处理规则

```text
.jsx
    → Script Artifact
    → Execute
    → DoJavaScript(source string)
       or DoJavaScriptFile(file path)

.psjs
    → UXP Script Artifact
    → Photoshop-supported Script Invocation

.ccx
    → Plugin Installation Artifact
    → CCD / UPIA Install
    → Installed Plugin
    → Photoshop Load
    → UXP Runtime
```

必须始终保持：

```text
Build
    ≠
Package
    ≠
Install
    ≠
Execute
```

并且：

```text
DoJavaScript / DoJavaScriptFile
    ≠
UPIA /install
```

## 安装结果边界

```text
UPIA Install Success
    ≠
Plugin Command Executed
```

UPIA 返回安装结果；Install 只建立 Installed Plugin 状态。Photoshop Load 是后续独立阶段，Load 完成后才进入 UXP Runtime；任何 Plugin Command Execute 又是独立操作。`IPluginRegistry` 只是项目抽象，不代表 Adobe 公开了对应 Registry API。

前向兼容和 Runtime 切换限制由[ExtendScript 到 UXP 的迁移](../best-practices/development-practices/extend_script-to-uxp-migration.md)维护。

<!-- README source: L1458-L1486, L1999-L2067 -->
<!-- END: auto-generated -->
