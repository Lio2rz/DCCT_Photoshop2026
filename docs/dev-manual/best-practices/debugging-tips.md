# 调试技巧
<!-- BEGIN: auto-generated -->

> 状态：目标设计。本文只记录故障定位顺序；工具链、语言规则和外部调用边界由各自权威章节维护。

## ExtendScript

VS Code、`typings/*.d.ts`、TypeScript 静态检查、Node Builder、ExtendScript Debugger 与 Photoshop 的关系见[工具链](../development/engineering-baseline/toolchain.md)；ES3 语法限制见[代码规则](../code-guidelines/code-guidelines.md)，执行调用顺序见[时序图](../structures/uml/sequence-diagram.md)。

排查顺序：

1. 确认失败发生在编辑器、Build、COM 调用还是 Photoshop Host。
2. 编辑器无报错不能证明 ES3 Runtime 支持该语法。
3. 输入为源码字符串时检查 `DoJavaScript`；输入为 `.jsx` 文件路径时检查 `DoJavaScriptFile`。
4. 检查最终 Artifact 是否仍依赖 `_shared/`、`lib/` 或 `typings/` 源码路径。
5. 保存 Photoshop Version、Arguments、ExecutionMode、序列化结果和错误信息。

两种 COM 方法的参数语义依据：`cep-resources@ab5e4e3e53a42fad08e1225a22a991bb1ffe73f6:Documentation/Product specific Documentation/Photoshop Scripting/photoshop-vbs-ref-2020.pdf#p.18`。

## UXP Script

`.psjs` 的已确认运行/调试入口和第三方外部调用限制由[技术难点](../technical-challenges/technical-challenges.md)维护；UDT 在工具链中的位置见[工具链](../development/engineering-baseline/toolchain.md)。

当脚本无法运行时，依次确认 Photoshop 是否至少为 23.5、UDT 调试是否至少为 1.6、文件扩展名是否为 `.psjs`，以及使用的入口是否在当前 Adobe 文档中有明确依据。不要用 `.jsx` 路径或伪造的外部 API 掩盖不受支持的调用方式。

## UXP Plugin

开发期应使用 UDT `Load` / `Debug`，发行验证才使用 `.ccx` Install；两者的差异见[部署工具](../deploy/deployment-tools.md)。

遇到如下错误：

```text
Such events are only allowed from inside the modal scope
```

应检查插件是否使用 `apiVersion: 2`，以及修改 Photoshop state 的操作是否包装在 `executeAsModal` 中。Modal scope 可涉及 Document、UI 和 Preferences state。依据：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/ps-reference/media/executeasmodal.md#L4-L19`。

## 安装故障

`.ccx` 安装成功不等于 Plugin Command 已执行。排查顺序为：

```text
Package exists
    → UPIA / CCD install result
    → refresh project plugin state
    → launch or restart Photoshop when required
    → verify plugin load
    → invoke plugin command separately
```

UPIA 路径不得硬编码；应从 Environment Detection、Configuration 或 Adobe Installation Discovery 获取。`/remove` 使用 `Plugin_Name`，不是未经证实的 plugin ID。参见 [Adobe UPIA 卸载文档](https://helpx.adobe.com/creative-cloud/apps/integration-with-other-apps/manage-plugins/uninstall-plugins-using-upia-tool.html)。

完整 Adobe 证据索引见[参考资料](../appendices/references/references.md)。

<!-- README source: L1332-L1359, L1363-L1384, L1424-L1517, L1721-L1750 -->
<!-- END: auto-generated -->
