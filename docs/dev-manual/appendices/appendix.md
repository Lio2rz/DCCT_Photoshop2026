# 附录
<!-- BEGIN: auto-generated -->

> 状态：目标设计。本附录汇总经审阅后的 Adobe 技术基线和项目解释边界；对应 Runtime、构建链和部署链尚未落地。

## Adobe 技术基线

本项目架构以本次审阅到的 Adobe 公开技术模型为依据：

1. ExtendScript 使用 ES3；UXP 使用支持 ES6 的 V8 JavaScript 引擎。UXP 并不因此保证全部更新的 JavaScript 特性都可用。
2. Photoshop standalone UXP Script 使用 `.psjs`，从 Photoshop 23.5 开始提供；可通过 Photoshop 的 Browse、拖放、Action 入口运行，并可从 UDT 1.6 起调试。
3. UXP Developer Tool 用于 UXP Plugin 的创建、加载、调试和打包。
4. UXP Plugin 使用 Adobe `manifest.json`；Manifest v5 引入新的插件权限模型和模态对话框 WebView，完整功能要求 Photoshop 23.3 / UXP 6.0 或更高版本。
5. Photoshop UXP Plugin 以 `.ccx` 形式分发；`.ccx` 是可安装插件包，不是 Script Artifact。
6. Creative Cloud Desktop / UPIA 负责插件安装与管理；UPIA 提供 install、remove、list 等命令，不负责执行 Plugin Command。
7. UXP Hybrid Plugin 是 UXP Plugin 与 Native C++ Library 的组合，不是 ExtendScript 与 UXP 的组合。
8. 对于 `apiVersion: 2` 插件，修改 Photoshop state 的操作需要遵循异步与 `executeAsModal` 边界；相关 state 可包括 Document、UI 和 Preferences。

## Runtime 与 Artifact 对照

| Package | Runtime | Artifact | 是否进入插件安装 | 目标调用方式 |
|---|---|---|---|---|
| ExtendScript | ExtendScript / ES3 | `.jsx` | 否 | `DoJavaScript` 接收源码字符串；`DoJavaScriptFile` 接收文件路径 |
| UXP Script | UXP / V8 | `.psjs` | 否 | Photoshop 支持的 Script 入口；第三方外部 API 暂无已核验证据 |
| UXP Plugin | UXP / V8 | `.ccx` | 是 | CCD / UPIA 安装，Photoshop 加载后再调用插件命令 |
| UXP Hybrid Plugin | UXP / V8 + Native C++ | `.ccx` | 是 | 与 UXP Plugin 相同的安装生命周期 |

## 证据解释边界

- “未检索到外部 `.psjs` API”只描述本次审阅的公开资料覆盖范围，不等同于永久不存在。
- `IPluginRegistry` 是项目设计抽象，不代表 Adobe 公开了同名 Registry API。
- `package.metadata.json` 是项目自定义 Metadata 草案，不是 Adobe Schema。
- `runtime.manifest` 是项目自定义字段，用于定位构建输入或包内声明的 Adobe Manifest；不应推导为 `.ccx` 外必然存在的 Adobe 文件。
- 任何“当前支持”“最低版本”结论都应连同来源修订或官方网页复核日期保存。

## 主要证据

- ES3 与 V8：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/uxp-for-you/uxp-for-extend_script-devs/index.md#L27-L36`
- `.psjs` 与 Photoshop 23.5：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/ps-reference/media/uxpscripting.md#L4-L14`
- UDT 脚本调试：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/scripting/getting-started/index.md#L18-L24`
- UDT 插件工具：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/devtool/index.md#L4-L4`
- `.ccx` 打包：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/distribution/packaging-your-plugin/index.md#L4-L39`
- Manifest v5：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/uxp-guide/uxp-misc/manifest-v5/index.md#L4-L9`
- Hybrid Plugin：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/hybrid-plugins/index.md#L4-L14`
- Modal scope：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/ps-reference/media/executeasmodal.md#L4-L19`
- `DoJavaScript` / `DoJavaScriptFile`：`cep-resources@ab5e4e3e53a42fad08e1225a22a991bb1ffe73f6:Documentation/Product specific Documentation/Photoshop Scripting/photoshop-vbs-ref-2020.pdf#p.18`

<!-- README source: L147-L156, L2101-L2112 -->
<!-- END: auto-generated -->
