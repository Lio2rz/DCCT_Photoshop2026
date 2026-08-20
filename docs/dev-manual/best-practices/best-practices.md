# 最佳实践
<!-- BEGIN: auto-generated -->

> 状态：目标设计。以下规则来自根 `README.md` 的设计约束；它们是后续实现和评审的验收标准，不表示仓库当前已满足。

## Artifact 核心规则

Artifact 的处理规则、Build / Package / Install / Load / Execute 差异由[部署流程](../deploy/deployment-process.md)统一维护；本页只保留用于评审的二十五条设计原则。

## 二十五条设计原则

1. ExtendScript 与 UXP Runtime 源码隔离。
2. ExtendScript 与 UXP 使用独立 Build Pipeline。
3. Capability 与 Runtime Implementation 分离。
4. `package.metadata.json` 是 Automation Framework 的 Package Metadata。
5. npm `package.json` 只用于 Node / TypeScript Toolchain。
6. Adobe `manifest.json` 只用于 UXP Plugin Runtime。
7. `.jsx` 属于 Script Execution Artifact。
8. `.psjs` 属于 UXP Script Execution Artifact。
9. `.ccx` 属于 Plugin Installation Artifact。
10. `DoJavaScript` 与 `DoJavaScriptFile` 只属于 ExtendScript Execution；前者接收源码字符串，后者接收文件路径。
11. UDT Package 与 Creative Cloud Desktop Install 属于 Adobe Plugin Lifecycle。
12. 仓库 CLI 不封装 UDT Package 或 Creative Cloud Desktop Install，也不负责执行 Plugin Command。
13. 不得假设 `.psjs` 可以通过 `DoJavaScript` 或 `DoJavaScriptFile` 执行。
14. 在本次审阅的公开 Photoshop UXP Scripting 文档中，未检索到与 ExtendScript COM `DoJavaScript` 等价的第三方外部 `.psjs` API；在获得正式证据前不得实现伪调用路径。
15. UXP Plugin 必须经过明确的 Plugin Lifecycle。
16. Physical Path 不作为稳定 Package Identity。
17. Capability ID 独立于 Runtime。
18. Runtime Implementation 通过 `(id, runtime.type)` 唯一确定。
19. `dist/` 是 Build Output，不是源码。
20. Script Package 最终应尽可能 Self-contained。
21. Compatibility 与 Tested Version 分别管理。
22. IDE 能识别的 JavaScript 特性不代表对应 Runtime 支持。
23. ExtendScript → UXP 迁移共享 Contract，而不是 Runtime Code。
24. Plugin Runtime Metadata 以 Adobe `manifest.json` 为正式来源。
25. Build、Package、Install、Execute 必须保持明确 Domain Boundary。

第 14 条是基于本次证据范围的工程约束，不是对 Adobe 将来能力的永久否定。已确认的 `.psjs` 入口与限制见：

- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/ps-reference/media/uxpscripting.md#L4-L14`
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/scripting/how-it-works/index.md#L85-L96`

<!-- README source: L2033-L2097 -->
<!-- END: auto-generated -->
