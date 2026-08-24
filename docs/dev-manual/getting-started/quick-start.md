# 快速开始

本页演示如何从仓库根目录构建并执行 ExtendScript JSX。仓库级 `execute` 命令首版仅支持 Windows，
通过 Windows PowerShell 和 Photoshop Automation/COM 调用 `DoJavaScriptFile`。

## 前置条件

- Node.js 24 LTS，以及根 `package.json` 固定的 pnpm 版本。
- Windows PowerShell（`powershell.exe`）。
- 已安装且正确注册 `Photoshop.Application` COM ProgID 的 Windows 版 Photoshop。
- Package 的 `host.minVersion` / `host.maxVersion` 必须覆盖实际启动的 Photoshop 版本。

执行器使用默认注册的 Photoshop 版本。若 Photoshop 尚未运行，COM 可以启动它；命令不提供选择特定安装版本的参数，
也不会在执行结束后退出 Photoshop。

## 安装与检查

```powershell
pnpm install --frozen-lockfile
pnpm check:workspace
pnpm check:types
pnpm test
```

## 构建示例 Package

先把 `example/hello_world` 构建为自包含 JSX：

```powershell
pnpm cli -- build extend_script --path example/hello_world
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
pnpm cli -- execute extend_script --path example/hello_world
```

也可以按 Capability ID 执行：

```powershell
pnpm cli -- execute extend_script --id photoshop.example.hello_world
```

这两种模式都会验证源码 Package、Metadata、构建产物是否存在且与当前源码一致，并在调用 JSX 前检查实际
Photoshop 版本是否满足 Metadata 的 Host 范围。`hello_world.jsx` 是交互式脚本；CLI 会等待用户关闭 Photoshop
中的提示框后再返回。

成功输出包含实际文件路径、Photoshop 版本和 `DoJavaScriptFile` 返回字符串。

## 直接执行 JSX 文件

`--file` 接受绝对路径或仓库根目录相对路径：

```powershell
pnpm cli -- execute extend_script --file extend_script/build/example/hello_world/hello_world.jsx
```

直接文件模式只检查目标是否为现存的 `.jsx` 普通文件。它不会读取 Package Metadata，也不会检查构建是否过期或
Host 版本是否兼容，因此只应执行用户明确信任的本地脚本。推荐的开发流程仍是 Build 后使用 `--id` 或 `--path`。

## 常见错误

| 诊断 | 含义与处理 |
| --- | --- |
| `CLI_USAGE` | `--id`、`--path` 和 `--file` 必须且只能提供一个。 |
| `BUILD_NOT_FOUND` | Package 尚未构建；先运行对应的 `build extend_script` 命令。 |
| `BUILD_OUTDATED` | 源码或 Metadata 在 Build 后已变化；重新构建。 |
| `EXECUTE_FILE_TYPE` / `EXECUTE_FILE_NOT_FOUND` | `--file` 不是现存的 `.jsx` 普通文件。 |
| `EXECUTE_PLATFORM` | 当前平台不是 Windows。 |
| `EXECUTE_TRANSPORT` | 找不到或无法启动 Windows PowerShell。 |
| `PHOTOSHOP_UNAVAILABLE` | Photoshop 未安装、COM 未注册或 Host 无法启动。 |
| `HOST_VERSION_MISMATCH` | Package Metadata 声明的 Host 范围不包含实际 Photoshop 版本。 |
| `EXECUTE_HOST` | Photoshop 或 JSX 在执行期间返回错误。 |
| `EXECUTE_PROTOCOL` | PowerShell Adapter 返回了无法解析或自相矛盾的结果。 |

首版不支持向 JSX 传递 `arguments`、执行源码字符串、设置超时、macOS AppleScript、UXP Script 或 Plugin Command。

接口依据：

- Adobe VBScript Reference：
  `cep-resources@ab5e4e3e53a42fad08e1225a22a991bb1ffe73f6`
  `Documentation/Product specific Documentation/Photoshop Scripting/photoshop-vbs-ref-2020.pdf#p.18`
- PowerShell `New-Object -ComObject`：
  <https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/new-object>
- Windows PowerShell `-EncodedCommand`：
  <https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_powershell_exe>
