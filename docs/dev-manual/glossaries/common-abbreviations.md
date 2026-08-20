# 常用缩写
<!-- BEGIN: auto-generated -->

| 缩写/扩展名 | 全称或含义 | 本项目语义 |
| --- | --- | --- |
| Adobe PS / PS | Adobe Photoshop | Automation Host |
| ES | ECMAScript；在本项目语境也可能简称 ExtendScript | 结合上下文区分标准与 Runtime |
| ES3 | ECMAScript 3 | ExtendScript 兼容开发基线 |
| UXP | Unified Extensibility Platform | Photoshop 现代 Script/Plugin Runtime 平台 |
| V8 | V8 JavaScript Engine | UXP 使用的现代 JavaScript Engine |
| UDT | UXP Developer Tool | UXP Script 调试及 Plugin 创建、加载、调试、打包工具 |
| CCD | Creative Cloud Desktop | `.ccx` 安装通道之一 |
| UPIA | Unified Plugin Installer Agent | UXP Plugin 安装与管理代理 |
| COM | Component Object Model | Windows Photoshop Automation 集成通道 |
| API | Application Programming Interface | Photoshop、Automation、UXP 或项目接口 |
| SDK | Software Development Kit | Adobe UXP/Hybrid/C++ 开发资料与工具集合 |
| DOM | Document Object Model | 必须区分 Photoshop DOM 与 Web Browser DOM |
| JS | JavaScript | 源码语言统称 |
| TS | TypeScript | UXP 开发/Build Toolchain；不是 Runtime Artifact |
| JSON | JavaScript Object Notation | Metadata、Manifest 与 Result 的数据格式 |
| npm | Node Package Manager | Node/TypeScript 工具链体系 |
| ID | Identifier | Capability 或 Adobe Plugin 的稳定标识；二者不可混淆 |
| CLI | Command-line Interface | 构建、验证或安装管理命令接口 |
| UI | User Interface | 自动化脚本默认不应依赖交互 UI |
| `.jsx` | ExtendScript 文件扩展名 | Script Execution Artifact |
| `.jsxinc` | ExtendScript include 文件扩展名 | 源码模块；目标 Build 后不应成为外部依赖 |
| `.psjs` | Photoshop UXP Script 文件扩展名 | standalone UXP Script Artifact |
| `.ccx` | Creative Cloud Extension 安装包扩展名 | UXP Plugin/Hybrid Plugin Installation Artifact |
| H1/H2/H3 | Markdown Heading Level | 文档结构术语，不属于 Runtime |

## 容易混淆的组合

```text
ES3 Runtime
    ≠
UXP / V8 Runtime

.jsx / .psjs
    ≠
.ccx

UDT Package
    ≠
CCD / UPIA Install

DoJavaScript / DoJavaScriptFile
    ≠
UPIA /install

Package Metadata ID
    ≠
Adobe Plugin ID
```

<!-- END: auto-generated -->
