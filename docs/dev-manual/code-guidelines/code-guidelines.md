# 代码规则
<!-- BEGIN: auto-generated -->

本页定义目标实现必须遵守的跨 Runtime 规则。当前仓库尚未落地对应源码和校验器。

## Runtime 源码隔离

ExtendScript 与 UXP 必须使用独立源码目录、Photoshop API 实现、模块系统、异步模型、文件 API、UI 代码、执行机制和 Build Pipeline。迁移时共享 Contract，不直接共享 Runtime Code。

可共享与不得共享的完整清单以[ExtendScript 到 UXP 的迁移原则](../best-practices/development-practices/extend_script-to-uxp-migration.md#extend_script-到-uxp-的迁移原则)为权威来源。

## ExtendScript ES3 策略

ExtendScript 源码按 ES3 兼容策略编写，原则上禁止直接依赖：

```text
let
const
arrow function
class
Promise
async / await
ES Module
Node.js API
Web Browser DOM
UXP API
```

```text
IDE Supported
    ≠
ExtendScript Runtime Supported
```

开发源码可以使用 `.jsxinc` 做内部模块化，但最终 `.jsx` 应尽可能 Self-contained，不得依赖源码树中的 `_shared/`、`lib/` 或 `typings/` 相对路径。

## UXP 异步和状态修改

UXP 实现不得机械翻译 ExtendScript 同步 DOM 调用。异步、`executeAsModal`、`batchPlay`、DOM、Permissions 与 Lifecycle 的权威边界见[技术难点](../technical-challenges/technical-challenges.md#异步与-modal-boundary)。

## 非交互自动化

可由外部系统直接执行的脚本默认必须支持 Non-interactive Execution，正常控制流原则上不得依赖 `alert()`、`confirm()` 或 `prompt()`。`interactive` 的默认值和 Schema 语义以[配置](../getting-started/configuration.md#interactive)为权威来源。

## 入口和身份

- Physical Path 不作为稳定 Package Identity。
- Capability ID 独立于 Runtime。
- Runtime Implementation 由 `(id, runtime.type)` 唯一确定。
- Script Loader 必须读取 `runtime.entry`，不得根据目录名推导入口。
- Plugin Runtime Metadata 以 Adobe `manifest.json` 为正式来源。
- 自定义 `package.metadata.json` 不得替代 Adobe Manifest，也不得塞入 npm `package.json`。

## 生命周期隔离

`.jsx`、`.psjs` 与 `.ccx` 的生命周期、`DoJavaScript`/`DoJavaScriptFile` 与 UDT Package / CCD Install 的
Domain Operation 分离，以及安装结果边界，统一见[部署流程](../deploy/deployment-process.md#处理规则)。

## 产物和测试

- `src/` 是 Source of Truth，`dist/` 是 Build Result。
- 禁止直接修改 `dist/`；任何修改都必须回到源码并重新 Build。
- Compatibility 与 Tested Version 分别管理。
- 每个实现必须接受统一 Arguments，返回统一 Result/Error，并通过 Schema、Build、Contract 和 Host Test。

<!-- END: auto-generated -->
