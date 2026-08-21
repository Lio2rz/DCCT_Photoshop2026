# 测试环境
<!-- BEGIN: auto-generated -->

测试环境验证开发工具链能否生成合规 Artifact，以及 Artifact 能否在声明的 Photoshop Host 中运行。
当前 Node 测试已覆盖 ExtendScript Schema、命令、Include、ES3 Policy、Build 和 Package；CI、Contract Test、
Photoshop Host Test 与已验证兼容矩阵仍未建立。

## 分层环境

| 层级 | 环境 | 主要验证 |
| --- | --- | --- |
| Schema Test | Node.js 24 LTS + pnpm + Validator | Metadata、Adobe Manifest、Request / Result Schema |
| Build Test | 干净、可复现的 Node.js Workspace | Lockfile、构建输出、Include Resolution、Bundle 完整性、Artifact Layout |
| Contract Test | Node 测试工具与 Runtime-neutral Fixtures | Arguments、Result、Error、Serialization 和非交互语义 |
| Photoshop Host Test | 明确版本和平台的真实 Photoshop | `.jsx` / `.psjs` 执行、Plugin Load / Install、实际 API 与 UI 行为 |

完整测试模型和职责见[测试](../tests/tests.md)。前三层通过不能替代 Photoshop Host Test。

## ExtendScript 检查

- 独立 ES3 Policy Check 已实现，拒绝现代语法和高置信度的未允许 Runtime API。
- Builder 已验证 `.jsxinc` 可解析且最终 `.jsx` 自包含，并把 JSX 与 Sidecar Metadata 写入 `build/`；
  Packager 验证单一 ZIP 的聚合布局与 `example` 组排除规则。
- `extend_script/typings/*.d.ts`、隔离的 `noEmit` 配置和编译型 Fixtures 已实现；Fixtures 同时验证 Node、
  Browser、UXP 与未纳入子系统的类型不会泄漏。
- 原始 `.jsx` / `.jsxinc` 的 TypeScript 临时检查投影仍待实现；当前 Typings 检查不能替代该投影。
- 真实 Photoshop Host Test 验证脚本结果、错误、序列化和非交互行为。

## UXP 检查

- UXP Script 与 Plugin 分别执行 Type Check、Bundle Test 和 Artifact Layout Test。
- `.psjs` 必须作为脚本测试，不得用 Plugin Load 成功替代。
- Plugin 必须在 UXP Developer Tool 和目标 Photoshop 中验证 Manifest、Load、Debug 与 Package；安装成功不等于命令执行成功。
- Hybrid 只有在实际引入 Native Library 后才增加目标平台、架构和 Native Boundary Matrix。

## 兼容矩阵

每个 Package 依据自身 `host.minVersion`、可选 `maxVersion` 与 `testedVersions` 建立矩阵。示例版本不能升级为全局最低版本，未设置最高版本也不能解释为已经支持未来版本。至少记录 Photoshop Version、OS/Architecture、Runtime、Artifact Hash、测试结果和执行日期。

## 隔离要求

测试必须从干净 Checkout 与固定 Lockfile 开始，产物只写入各 Runtime 的 Staging、`build/` 或 `dist/`。测试环境不得从开发机上未声明的全局包、已有输出或源码目录中的残留文件取得输入。交付边界见[生产环境](production-environment.md)。

<!-- END: auto-generated -->
