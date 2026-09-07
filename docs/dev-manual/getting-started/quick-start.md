# 快速开始

本页演示如何从仓库根目录构建示例、在 Photoshop 中执行 JSX，再全量构建并生成发行 ZIP。
仓库级 `execute` 命令首版仅支持 Windows，通过 Windows PowerShell 和 Photoshop Automation/COM 调用
`DoJavaScriptFile`。

## 前置条件

校验、构建和打包需要 Node.js 24 LTS，以及根 `package.json` 固定的 pnpm 版本。
这些操作在 Node 中离线处理源码，不需要启动 Photoshop，也不依赖 Windows PowerShell。

执行 JSX 时还需要：

- Windows PowerShell（`powershell.exe`）。
- 已安装且正确注册 `Photoshop.Application` COM ProgID 的 Windows 版 Photoshop。
- Package 的 `host.minVersion` / `host.maxVersion` 必须覆盖实际启动的 Photoshop 版本。

执行器使用默认注册的 Photoshop 版本。若 Photoshop 尚未运行，COM 可以启动它；命令不提供选择特定安装版本的参数，
也不会在执行结束后退出 Photoshop。

若只准备构建或发行产物，可以跳过两个执行章节，继续[全量构建与打包](#全量构建与打包)。

## 安装与检查

```powershell
pnpm install --frozen-lockfile
pnpm check:workspace
pnpm check:types
pnpm test
```

下文通过 `pnpm cli <command> ...` 传参，`cli` 后直接跟子命令，不额外插入 `--` 分隔符。

## 构建示例 Package

先把 `example/hello_world` 构建为自包含 JSX；Build 会先校验该 Package，再写入产物：

```powershell
pnpm cli build extend_script --path example/hello_world
```

输出位于：

```text
extend_script/build/example/hello_world/hello_world.jsx
extend_script/build/example/hello_world/package.metadata.json
```

Build 与 Execute 是独立生命周期。`execute` 不会自动运行 Build；源码或 Metadata 在 Build 后发生变化时，
Package 执行会报告 `BUILD_OUTDATED`，需要重新构建。

## 通过 Package 执行

按 Package 路径执行：

```powershell
pnpm cli execute extend_script --path example/hello_world
```

也可以按 Capability ID 执行：

```powershell
pnpm cli execute extend_script --id photoshop.example.hello_world
```

这两种模式都会验证源码 Package、Metadata、构建产物是否存在且与当前源码一致，并在调用 JSX 前检查实际
Photoshop 版本是否满足 Metadata 的 Host 范围。`hello_world.jsx` 是交互式脚本；CLI 会等待用户关闭 Photoshop
中的提示框后再返回。

成功输出包含实际文件路径、Photoshop 版本和 `DoJavaScriptFile` 返回字符串。

## 直接执行 JSX 文件

`--file` 接受绝对路径或仓库根目录相对路径：

```powershell
pnpm cli execute extend_script --file extend_script/build/example/hello_world/hello_world.jsx
```

直接文件模式只检查目标是否为现存的 `.jsx` 普通文件。它不会读取 Package Metadata，也不会检查构建是否过期或
Host 版本是否兼容，因此只应执行用户明确信任的本地脚本。推荐的开发流程仍是 Build 后使用 `--id` 或 `--path`。

<!-- BEGIN: auto-generated -->
## 全量构建与打包

完成示例构建与执行后，可以校验并构建仓库中的全部 Package：

```powershell
pnpm validate:extendscript
pnpm build:extendscript
```

`validate` 只报告校验结果；`build` 会再次校验，并将全部产物写入
`extend_script/build/<group>/<package>/`。每个包包含自包含 JSX 和 `package.metadata.json`，
规则包还包含 `rule.json`。全量构建会替换整个 `extend_script/build/`，应在 `extend_script/src/` 中修改源码。

生成发行 ZIP：

```powershell
pnpm package:extendscript
```

打包命令会自动全量校验、重新构建，再写入 `extend_script/dist/extend_script.zip`，
因此只需要发行包时可以直接运行它。命令不接受 `--id` 或 `--path`，成功信息包含 ZIP 路径、包数量和 SHA-256。
这些命令不会自动运行 `pnpm check:types`、`pnpm test` 或 Photoshop。

顶层 `example` 组参与校验和构建，但不进入发行 ZIP；刚才的 `example/hello_world` 因此不会出现在归档中。
ZIP 收录其他组的包，例如 `qa/ext_is_lowercase`，并直接保留 `<group>/<package>/` 层级。

## 确认产物

在 Windows PowerShell 中检查示例产物和发行归档，并计算归档校验值：

```powershell
Get-ChildItem -LiteralPath extend_script/build/example/hello_world
Get-Item -LiteralPath extend_script/dist/extend_script.zip
Get-FileHash -LiteralPath extend_script/dist/extend_script.zip -Algorithm SHA256
```

将 SHA-256 与打包成功信息中的值比较，十六进制字母大小写不影响结果。打开 ZIP 后，应能看到类似以下内容：

```text
qa/ext_is_lowercase/ext_is_lowercase.jsx
qa/ext_is_lowercase/package.metadata.json
qa/ext_is_lowercase/rule.json
```

归档内没有外层 `extend_script/build/` 目录，也不包含 `example/`、`.jsxinc` 源码或开发期 `.d.ts`。
如果仓库中只有示例包或没有 Package，打包会提示 `No distributable ExtendScript packages found.`，
不会生成 ZIP，并会清理旧的发行产物。

完整命令选项、输出结构与失败处理见[部署](../deploy/deployment.md)。
<!-- END: auto-generated -->

## 常见错误

| 诊断 | 含义与处理 |
| --- | --- |
| `CLI_USAGE` | `execute` 必须且只能提供一个选择器；`build` 的 `--id` 与 `--path` 互斥；`package` 不接受选择器。 |
| `BUILD_WRITE` | 无法写入构建目录；检查路径权限和文件占用，处理后重新构建。 |
| `PACKAGE_READ` / `PACKAGE_ZIP` / `PACKAGE_WRITE` | 读取、压缩或写入发行产物失败；按诊断处理后重新打包。 |
| `BUILD_NOT_FOUND` | Package 尚未构建；先运行对应的 `build extend_script` 命令。 |
| `BUILD_OUTDATED` | 源码或 Metadata 在 Build 后已变化；重新构建。 |
| `EXECUTE_FILE_TYPE` / `EXECUTE_FILE_NOT_FOUND` | `--file` 不是现存的 `.jsx` 普通文件。 |
| `EXECUTE_PLATFORM` | 当前平台不是 Windows。 |
| `EXECUTE_TRANSPORT` | 找不到或无法启动 Windows PowerShell。 |
| `PHOTOSHOP_UNAVAILABLE` | Photoshop 未安装、COM 未注册或 Host 无法启动。 |
| `HOST_VERSION_MISMATCH` | Package Metadata 声明的 Host 范围不包含实际 Photoshop 版本。 |
| `EXECUTE_HOST` | Photoshop 或 JSX 在执行期间返回错误。 |
| `EXECUTE_PROTOCOL` | PowerShell Adapter 返回了无法解析或自相矛盾的结果。 |

源码、Metadata 或 include 校验失败时，先修复诊断指向的文件，再运行构建或打包；详细规则见
[部署中的失败处理](../deploy/deployment.md#失败处理与退出码)。

`execute` 首版不支持向 JSX 传递 `arguments`、执行源码字符串、设置超时、macOS AppleScript、UXP Script
或 Plugin Command。

接口依据：

- Adobe VBScript Reference：
  `cep-resources@ab5e4e3e53a42fad08e1225a22a991bb1ffe73f6`
  `Documentation/Product specific Documentation/Photoshop Scripting/photoshop-vbs-ref-2020.pdf#p.18`
- PowerShell `New-Object -ComObject`：
  <https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/new-object>
- Windows PowerShell `-EncodedCommand`：
  <https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_powershell_exe>
