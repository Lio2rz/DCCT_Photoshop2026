# 部署流程
<!-- BEGIN: auto-generated -->

> 状态：ExtendScript Build、聚合 ZIP Package 和 Windows 文件 Execute 已实现；其余 Runtime 流程仍表达
> 目标生命周期和工具边界。具体构建与打包操作见[部署](deployment.md)。

完整的四 Runtime 生命周期图由[部署图](../structures/uml/deployment-diagram.md)维护。本页是 Build、Package、Install、Load 与 Execute 处理规则的权威说明。

## 处理规则

```text
.jsx source
    → Build
    → Self-contained .jsx
    → Build directory (.jsx + package.metadata.json + optional rule.json)
        ├─ Execute → DoJavaScriptFile(file path)
        └─ Package (validate + rebuild; exclude example) → extend_script.zip

.psjs
    → UXP Script Artifact
    → Photoshop-supported Script Invocation

.ccx
    → Plugin Installation Artifact
    → Creative Cloud Desktop Install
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
UDT Package / Creative Cloud Desktop Install
```

## 安装结果边界

```text
Creative Cloud Desktop Install Success
    ≠
Plugin Command Executed
```

UDT 负责创建 `.ccx`，Creative Cloud Desktop 负责安装；两者都不由仓库 CLI 调用。Install 只建立 Installed Plugin
状态，Photoshop Load 与 Plugin Command Execute 仍是后续独立操作。本项目不定义插件安装或注册接口。

仓库级 `package extend_script` 与 UDT Package 同名但对象不同：前者全量校验并重新构建，再将顶层非 `example`
组的自包含 `.jsx`、Sidecar Metadata 与可选 `rule.json` 聚合为 `extend_script/dist/extend_script.zip`，
不安装，也不执行 Photoshop。命令、归档结构与失败处理见[部署中的 Package 流程](deployment.md#package)。

前向兼容和 Runtime 切换限制由
[ExtendScript 到 UXP 的迁移](../best-practices/development-practices/extendscript-to-uxp-migration.md)维护。

<!-- README source: L1458-L1486, L1999-L2067 -->
<!-- END: auto-generated -->
