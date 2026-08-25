# ExtendScript 开发文档审计
<!-- BEGIN: auto-generated -->

## 审计基线

- 审计日期：2026-08-25。
- 审计对象：`docs/dev-manual/development/extend-script` 下全部 24 篇 Markdown 文档。
- 代码基线：`0ac03bb record C15 Photoshop 26.11 validation`。
- 原始规模：1,870 行。
- 原始组合 SHA-256：`e89480ab576d35de97d6e4c6477a70350de919aeefe90d0ee097420436af0672`。
- Photoshop 知识库：`photoshop-dev-20260818-2299ffaf280c`。
- 宿主证据：既有 Windows Photoshop `26.11.0` 记录；本次不新增 Photoshop 实测结论。

组合指纹按相对路径排序，并依次写入“路径、NUL、文件原始字节”计算。审计覆盖 Package Metadata、Rule
Manifest、CLI、Checker、actual guard、19 个 Collector 和 4 个共享 Include；源码和 Schema 仅作为事实来源，
本次不修改。

## 审计结论

24 篇文档全部完成逐项核对，其中 22 篇存在可证实偏差并已修正；C15、C17 页面与当前实现一致，保持不变。
主要问题不是措辞偏好，而是会导致新 Package 或外部 Host 按错误契约实现的事实偏差。

| 级别 | 发现 | 修正 |
| --- | --- | --- |
| P1 | 主指南仍使用管道字符串和 select 索引 | 改为 `{label,value}`、语义值、数值范围和参数关系 |
| P1 | 主指南漏掉 Create 及 Rule Package 的 Host 代码依赖 | 增加普通脚手架边界和 Checker/guard/测试补齐步骤 |
| P1 | 两层宿主的最低前提、传输和错误语义不完整 | 拆分 Photoshop Execution Host 与 Rule Host 最小契约 |
| P1 | 请求 Schema 退出码和参数/能力执行顺序错误 | 纠正为实际 `runCheckCommand` 顺序和退出码 |
| P1 | QA 总览仍列旧参数、副作用和空 evidence | 以当前 Manifest、Collector 和 Metadata 全量重写 |
| P2 | C02、C04 仍描述旧索引参数 | 改为 `targetMajorVersion`、`mode`、`bitsPerChannel` 语义值 |
| P2 | C03 声明 Manifest 不存在的 1～300000 范围 | 仅记录有限 number 和默认值，不虚构上下界 |
| P2 | C08 把 `\s` 误写为允许字符 | 改为 ASCII 与 U+0020 的精确政策 |
| P2 | C09 未区分 Collector fact 与 Checker lexicon evidence | 分别记录两类 evidence 的生产者与时序 |
| P2 | 16 个页面仍展示 `evidence: []` | 按 JSX 当前 `qaFact` 调用替换为真实结构 |
| P2 | Example 页面模糊了 Execute、Check 和 `--file` 边界 | 明确普通/Rule 示例、脚手架关系和诊断入口限制 |

## 24 篇覆盖账本

| 文档 | 结果 | 主要处理 |
| --- | --- | --- |
| `extend-script.md` | 已修正 | 重构为创建、两层 Host、生命周期和验收权威指南 |
| `example/example.md` | 已修正 | 区分 Execute 与 Check |
| `example/hello-world.md` | 已修正 | 说明普通骨架关系与 `--file` 限制 |
| `example/host-result-rule.md` | 已修正 | 说明示例版本值和 Host Checker 依赖 |
| `qa/qa.md` | 已修正 | 参数、evidence、兼容证据和副作用总览 |
| `qa/ext-is-lowercase.md` | 已修正 | Collector fact evidence |
| `qa/ps-version.md` | 已修正 | `targetMajorVersion` 与 fact evidence |
| `qa/resolution-check.md` | 已修正 | 移除虚构参数范围 |
| `qa/color-mode-check.md` | 已修正 | 语义参数与 fact evidence |
| `qa/alpha-bit-count.md` | 已修正 | 双事实 evidence |
| `qa/background-exist.md` | 已修正 | 背景层 evidence |
| `qa/total-layers.md` | 已修正 | 顶层数量 evidence |
| `qa/layer-naming-check.md` | 已修正 | 字符政策与 evidence |
| `qa/layer-naming-meaning-check.md` | 已修正 | fact/lexicon evidence 边界 |
| `qa/layer-nameing-copy-check.md` | 已修正 | 容器数量 evidence |
| `qa/has-empty-layer.md` | 已修正 | bounds evidence |
| `qa/has-hidden-layer.md` | 已修正 | visible evidence |
| `qa/has-over-size-layer.md` | 已修正 | bounds 与画布 evidence |
| `qa/zero-fill-opacity-layer.md` | 已修正 | opacity evidence |
| `qa/color-threshold-value.md` | 通过 | 当前 HSB、参数、状态和 `26.11.0` 证据一致 |
| `qa/is-tga-rle.md` | 已修正 | TGA Header evidence |
| `qa/is-gray.md` | 通过 | 当前隔离副本、ActionDescriptor 和清理一致 |
| `qa/has-transparency-pixel.md` | 已修正 | 复合直方图 evidence |
| `qa/naming-with-space.md` | 已修正 | 文件名 stem evidence |

## 权威契约收敛

新版 `extend-script.md` 明确以下首次发布契约：

- Create 只生成普通 JSX 与 Metadata，不生成 Rule Manifest、Checker、测试或文档。
- Rule Package 的 ZIP 只携带 entry、Metadata 和 Rule；Checker Registry 必须由 Rule Host 自行携带。
- 当前不发布 `actual.schema.json`；`validateActual` 和测试是实际 Collector 数据契约。
- Select 传递 Option 的语义值；旧参数名、旧索引和旧 options 格式直接报错。
- `execute --file` 是绕过 Package/Host 校验的诊断入口，不是正式验收路径。
- Metadata Host 范围、Rule compatibility 和 `testedVersions` 分别表示可执行范围、规则环境和实测证据。
- Windows、PowerShell、COM、10 MiB 输出和无 timeout/retry/cancel 是当前 CLI 限制，不是 Adobe 通用限制。

## 来源与证据等级

- JSON Schema、CLI、Checker 和 JSX 当前源码为仓库行为事实。
- 本地 Photoshop KB 的 VBScript Reference 2020 pp.20–22 证明
  `CreateObject("Photoshop.Application")` 与 `Application.Version` 的文档支持；来源修订
  `ab5e4e3e53a42fad08e1225a22a991bb1ffe73f6`。
- Schema、类型、测试、Validate 和 Build 只记为离线验证。
- Photoshop `26.11.0` 只沿用既有 C15 和 COM 通道证据，不扩展到全部 Package 或其他版本。

## 保留与未关闭项

1. `create` 模板仍把 `#target photoshop` 放在 Capability 注释之前；本次只在文档提供生成后校正清单，
   源码修正另行处理。
2. Photoshop v23～v27 严格 Host 矩阵尚未完成，不能关闭 QA 兼容证据缺口。
3. 当前参考 Rule Host 的 platform/Host compatibility 结果在 Collector 成功后生成；本文按事实记录，
   没有把它误写为统一的 JSX 前置门禁。
4. 文档树同步工具报告的其他手册既有缺失页面不属于本次范围；本次不得新增 ExtendScript 或审计树缺口。

## 验证记录

- 24/24 篇 ExtendScript 文档通过自动生成标记、UTF-8/CRLF、旧契约词和内部链接检查。
- 修正后规模为 2,117 行，组合 SHA-256 为
  `c92d321653c286182b026e5dfc38f38a1072f100eab3c03b8b2d04b0626fb567`。
- 30 个 JSON 围栏全部可解析；89 个相对链接全部存在。
- 19/19 个 QA 页面中的 Collector fact evidence 来源与当前 JSX `qaFact` 调用逐项一致。
- `pnpm check:workspace`：通过。
- `pnpm check:types`：通过。
- `pnpm check:types:extendscript`：通过。
- `pnpm test`：52/52 通过。
- `pnpm validate:extendscript`：19 个 QA Package 及工作区校验通过。
- 两次 `pnpm build:extendscript` 的构建树 SHA-256 均为
  `1689b47c583f6b3a9afb7cfeb6b9194ebbc7fdfe7360e07e654d362cfbeb0c92`。
- 两次 `pnpm package:extendscript` 的 ZIP SHA-256 均为
  `7c93215e58ebf095c325706337bd5e749cc176d110e54402db909f7a7dfcc34b`。
- 文档树同步在本次 ExtendScript 和审计范围内没有缺失、孤立或命名问题；全局仍有 87 个既有缺失骨架，
  不属于本次范围。
- `git diff --check`：通过。
- 本次没有执行 Photoshop；宿主结论只沿用既有 `26.11.0` 证据。

<!-- END: auto-generated -->
