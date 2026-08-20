# 参考资料
<!-- BEGIN: auto-generated -->

> 本页记录本次 README Adobe 事实审阅使用的来源。项目内部设计结论必须与事实来源分开标注。

## 本地知识包

审阅时活动知识包：`photoshop-dev-20260818-2299ffaf280c`。本地工具报告 `healthy: true`、hybrid 检索后端、1123 份文档；下列引用均包含来源修订与精确行号或 PDF 页码。

### ExtendScript 与 UXP JavaScript

- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/uxp-for-you/uxp-for-extend_script-devs/index.md#L27-L36`
  - ExtendScript 使用 ES3。
  - UXP 使用支持 ES6 的 V8 JavaScript 引擎。
  - Adobe 同时提醒并非所有更新特性都在 UXP 中使用或受支持。

### UXP Scripting

- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/ps-reference/media/uxpscripting.md#L4-L14`
  - Photoshop 23.5 起支持 standalone UXP JavaScript 文件。
  - `.psjs` 的 Browse、拖放与 Action 入口。
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/scripting/getting-started/index.md#L18-L24`
  - UDT 1.6 起支持 Debug Script。
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/scripting/how-it-works/index.md#L67-L82`
  - Script 权限由 Photoshop 管理，不需要 Plugin Manifest 配置。
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/scripting/how-it-works/index.md#L85-L96`
  - Photoshop 23.5 / UDT 1.6 的首发版本说明。
  - 首发资料中的 inter-script、arguments 和 plugin invocation 限制。

### UXP Developer Tool 与 `.ccx`

- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/devtool/index.md#L4-L4`
  - UDT 创建、加载、调试和打包 UXP Plugin。
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/distribution/packaging-your-plugin/index.md#L4-L39`
  - Photoshop UXP Plugin 以 `.ccx` 分发。
  - UDT Package 工作流。
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/distribution/distribution-options/index.md#L17-L17`
  - 双击 `.ccx` 后由 Creative Cloud 应用安装。

### Manifest、Hybrid 与 Modal

- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/uxp-guide/uxp-misc/manifest-v5/index.md#L4-L9`
  - Manifest v5 的权限模型与模态对话框 WebView。
  - 完整功能要求 Photoshop 23.3 / UXP 6.0。
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/uxp-guide/uxp-misc/manifest-v4/photoshop-manifest/index.md#L36-L47`
  - `apiVersion: 2` 与 modal JavaScript paradigm。
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/hybrid-plugins/index.md#L4-L14`
  - UXP Hybrid Plugin 是 UXP Plugin 与 C++ Native Libraries 的组合。
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/ps-reference/media/executeasmodal.md#L4-L19`
  - 修改 Photoshop state 时的 modal scope。
- `uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/getting-started/editing-the-document/index.md#L45-L89`
  - 修改 Document 的 `executeAsModal` 示例与错误表现。

### Photoshop Automation / COM

- `cep-resources@ab5e4e3e53a42fad08e1225a22a991bb1ffe73f6:Documentation/Product specific Documentation/Photoshop Scripting/photoshop-vbs-ref-2020.pdf#p.18`
  - `DoJavaScript` 接收 JavaScriptCode。
  - `DoJavaScriptFile` 接收 JavaScriptFile。
  - 两者均可接收可选 Arguments 与 ExecutionMode。

## Adobe 官方网页补充

本地 Photoshop 知识包没有检索到 UPIA 命令行参数的强证据，因此该部分使用 Adobe 官方网页补证：

- [Install plugins using UPIA tool](https://helpx.adobe.com/creative-cloud/apps/integration-with-other-apps/manage-plugins/install-plugins-using-upia-tool.html)
- [Uninstall plugins using UPIA tool](https://helpx.adobe.com/creative-cloud/apps/integration-with-other-apps/manage-plugins/uninstall-plugins-using-upia-tool.html)
- [List plugins using UPIA tool](https://helpx.adobe.com/creative-cloud/apps/integration-with-other-apps/manage-plugins/list-plugins-using-upia-tool.html)
- [Adobe Developer Blog：How to Install UXP Plugins Using Command Line Tools](https://blog.developer.adobe.com/en/publish/2022/03/how-to-install-uxp-plugins-using-command-line-tools)

Adobe 当前卸载帮助页使用 `Plugin_Name`，所以本手册不把 `/remove` 参数写成未经证实的 plugin ID。

<!-- README source: Adobe facts in L28, L154-L156, L215-L233, L326-L339, L401-L423, L664, L1186-L1188, L1367, L1444-L1505, L1725, L2101-L2112 -->
<!-- END: auto-generated -->
