# 部署流程
<!-- BEGIN: auto-generated -->

> 状态：目标设计。流程图表达期望的生命周期和边界，不表示流水线、执行器或插件管理组件已实现。

完整的四 Runtime 生命周期图由[部署图](../structures/uml/deployment-diagram.md)维护。本页是 Build、Package、Install、Load 与 Execute 处理规则的权威说明。

## 处理规则

```text
.jsx source
    → Build
    → Self-contained .jsx
    → Script Package (.jsx + package.metadata.json)
    → Execute
    → DoJavaScript(source string)
       or DoJavaScriptFile(file path)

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

仓库级 `package extend_script` 与 UDT Package 同名但对象不同：前者只把自包含 `.jsx` 和 Sidecar Metadata
组合为目录化 Script Package，不生成归档、不安装，也不执行 Photoshop。

前向兼容和 Runtime 切换限制由[ExtendScript 到 UXP 的迁移](../best-practices/development-practices/extend_script-to-uxp-migration.md)维护。

<!-- README source: L1458-L1486, L1999-L2067 -->
<!-- END: auto-generated -->
