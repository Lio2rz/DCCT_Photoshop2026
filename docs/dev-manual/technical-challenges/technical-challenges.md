# 技术难点
<!-- BEGIN: auto-generated -->

> 状态：部分实现。Windows ExtendScript 文件执行通道已经落地；跨平台或 UXP Executor、安装器和注册表抽象尚未落地。

脚本执行与插件安装的 Domain Operation、接口职责和依赖方向由[模块划分](../structures/module-division.md)统一定义；本文不重复其流程图与接口清单。

## UXP Script 的外部调用边界

UXP Script 使用 `.psjs` 文件并在 UXP Runtime 中运行。已审阅的 Adobe Photoshop UXP Scripting 文档确认以下执行或调试入口：

- `File > Scripts > Browse...`
- Drag & Drop
- Photoshop Action
- UXP Developer Tool Debug

Photoshop 23.5 起提供 standalone UXP Scripting；UDT 1.6 起可调试脚本。依据：

- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/ps-reference/media/uxpscripting.md#L4-L14`
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/scripting/getting-started/index.md#L18-L24`
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/scripting/how-it-works/index.md#L85-L96`

在本次审阅的公开文档范围内，未检索到供第三方外部进程调用、与 ExtendScript Automation / COM `DoJavaScript` 等价的 `.psjs` API。这是证据范围内的保守结论，不是对 Adobe 将来能力的永久否定。

因此目标架构必须认为：

```text
ExtendScript external execution
    ≠
UXP Script invocation
```

禁止假设：

```text
DoJavaScript("foo.psjs")
```

也不得假设存在未经 Adobe 正式定义的：

```text
DoUxpJavaScript(...)
```

外部调用层可以预留：

```text
IUxpScriptExecutor
```

但在确认正式、稳定并受支持的外部调用机制前，不得提供伪实现，也不得把 `.psjs` 透明替换为 `.jsx` 的执行路径。

## 异步与 Modal Boundary

UXP 与 ExtendScript 的重要差异之一是执行模型。对于 `apiVersion: 2` 插件，修改 Photoshop 状态的操作需要进入 modal scope；相关状态包括 Document、UI 和 Preferences。`executeAsModal` 提供该作用域。依据：

- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/ps-reference/media/executeasmodal.md#L4-L19`
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/uxp-guide/uxp-misc/manifest-v4/photoshop-manifest/index.md#L36-L47`
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/getting-started/editing-the-document/index.md#L45-L89`

因此迁移时不能把：

```text
ExtendScript synchronous DOM call
```

机械翻译为：

```text
UXP DOM call
```

而应逐项重新评估：

```text
async / await
executeAsModal
batchPlay
UXP DOM
Permission
Lifecycle
```

并非所有异步调用都需要 modal scope；判断依据是该操作是否会修改 Photoshop state，以及目标插件的 `apiVersion`。

迁移契约与 Runtime Code 的边界由[ExtendScript 到 UXP 的迁移](../best-practices/development-practices/extend_script-to-uxp-migration.md)维护。

<!-- README source: L330-L369, L1721-L1750 -->
<!-- END: auto-generated -->
