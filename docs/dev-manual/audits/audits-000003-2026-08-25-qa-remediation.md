# QA 整改复审

- 复审日期：2026-08-25
- 原始报告：[完整产物审计（2026-08-24）](audits-000002-2026-08-24-qa-items.md)
- 代码基线：`09ad403 refine Rule v1 contracts`、`7d7990f fix remaining QA audit findings`、
  `586f953 restore C15 HSB threshold checks`
- 范围：仅复审 `extend_script/src/qa` 的整改及其同仓库 Rule Host 契约，不改写历史报告

## 结论

本轮在首次发布前原地收敛 Rule Schema v1，不增加迁移器、旧参数别名、`actual.schema.json` 或
`actualVersion`。19 个 Checker 都增加了运行时 `actual` 守卫；Select 参数改为结构化语义值，数值参数支持
边界和跨参数关系，Collector evidence 统一为轻量结构。C15 保留 RGB、R、G、B、Saturation 和 Brightness；
HSB 路径使用完整 `Inpt=RGBC`、`Otpt=HSBl` 描述符，并把所有转换限制在合并的隔离副本中。

原报告 17 项发现中，14 项已关闭；P1-06 和 P2-07 部分关闭，P2-06 因缺少 Photoshop v23～v27 严格宿主
矩阵保持打开。Photoshop Dev MCP 的 COM 运行时持续返回“RPC 服务器不可用”，但仓库 CLI 的 COM 执行链路
成功连接 Photoshop `26.11.0` 并完成 C15 宿主验证；因此仅向 C15 Metadata 写入该精确版本。

## 发现状态

| 发现 | 状态 | 复审证据 |
| --- | --- | --- |
| P1-01～P1-05 | 已关闭 | C03、C06、C09、C15、C17 已按 Collector/Host 分层契约修正，并覆盖错误与清理路径。 |
| P1-06 | 部分关闭 | C15 已恢复等价 HSB 业务路径，并在 Photoshop `26.11.0` 验证合并隔离副本、完整 `HsbP` 描述符、S/B 通道与 Rule Host 判定；其余严格版本和真实 Host 强制异常路径未完成。 |
| P2-01～P2-03 | 已关闭 | C05、C10、C11 的通道、命名重复和空图层语义已修正。 |
| P2-04 | 已关闭 | C15 `minimum`、`maximum` 仅接受 0～255 整数且要求 `minimum <= maximum`；Host 在执行 JSX 前返回 `RULE_PARAMETER_RANGE` 或 `RULE_PARAMETER_RELATION`。 |
| P2-05 | 已关闭 | C18 的透明度检查与临时文档清理已修正。 |
| P2-06 | 未关闭 | 尚未在 Photoshop v23、v24、v25、v26、v27 分别执行 C01～C19 和强制异常快照；不得以离线构建替代。 |
| P2-07 | 部分关闭 | 已有语义参数、Checker `validateActual`、结构化 evidence 和内部复用原语；完整声明式 DSL 与独立 actual sidecar 暂缓。 |
| P2-08 | 已关闭 | C03 使用 `UnitValue.as("px")`，不再写全局单位首选项。 |
| P3-01～P3-02 | 已关闭 | C04 模式/位深参数和 C16 TGA RLE 文件读取已修正。 |
| P3-03 | 已关闭 | C08 仅接受 ASCII 字母、数字、`_`、`/`、U+0020；C19 只把 U+0020 识别为空格。 |

## Rule v1 契约

- Select 选项使用 `{label, value}`，请求传递语义值；旧管道字符串、索引值和旧参数名直接校验失败。
- C02 使用 `targetMajorVersion`；C03 使用 `sizePx`；C04 使用 `mode`、`bitsPerChannel`；C15 使用
  `channel`、`minimum`、`maximum`。
- 数值参数声明 `minimum`、`maximum`；通用关系使用 `{left, op: "lte", right}`。
- 每个 Checker 在判定前严格验证必需字段、数组项与有限数值。Collector 数据不符统一返回
  `error/COLLECTOR_CONTRACT_INVALID`，不做字符串或零值强制转换。
- evidence 采用 `{kind, source, value?, unit?, details?}` 并稳定排序。C09 继续记录目标/实际语言、回退状态、
  Provider 版本、检查数量与未知词项。

本项目尚未发布，Rule Package 与 Host 同仓库、统一构建并同步交付，因此上述契约直接作为首次发布基线。
`schemaVersion` 保持 1，各 QA Package 版本保持 `1.0.0`；这表示首次发布契约，不承诺兼容开发期快照。
只有在第三方 Package、Host 与 Package 独立发布、Collector 结果持久化重放或出现多个独立 Host 时，才重新评估
`actual.schema.json`、契约版本和迁移机制。

## Photoshop 状态安全

- C03 只读取活动文档宽高并显式转换为像素，不修改 RulerUnits、TypeUnits、保存状态或活动文档。
- C15 在隔离副本文档中取消选择并读取 component channel histogram；Saturation/Brightness 在合并副本中执行
  RGB→HSB 转换。`finally` 关闭副本且恢复源活动文档；不使用剪贴板，不修改原文档图层、通道、选择区、历史
  或保存状态。
- C17 在隔离副本文档中创建 Black & White 调整层并读取差值直方图，`finally` 关闭副本且恢复源活动文档；
  不修改原文档历史或保存状态。
- C18 同样依赖一次性副本文档并在成功和异常路径关闭。状态泄漏在所有 Photoshop 版本上都属于缺陷。

这些状态安全结论具有代码结构、离线模拟和异常注入证据；C15 成功路径另有 Photoshop `26.11.0` 宿主证据。
C15/C17/C18 的真实 Host 强制异常路径及其余版本仍不能表述为实测通过。

## 兼容性判定

| 范围 | 判定 |
| --- | --- |
| Windows Photoshop v23～v27 | 严格验证范围；五个大版本缺少任一版本的完整矩阵都不能关闭 P2-06。 |
| Photoshop v22 及以下 | 尽力支持；API 不可用可记录为限制，状态泄漏仍算缺陷。 |
| Photoshop v28 及以上 | 发布时尚属未来版本；获得 Host 后尽力验证，不预先声明实测。 |
| Metadata `minimumVersion` | 文档/API 支持声明，不等于宿主实测。 |
| Metadata `testedVersions` | 只写实际成功执行的精确 `app.version`；本轮仅 C15 新增 `26.11.0`。 |

P2-06 的关闭条件是：在 v23～v27 每个版本执行 C01～C19，并对 C15、C17、C18 的成功与强制异常路径比较
活动文档、文档数、图层、通道、选择区、历史、保存状态、首选项和剪贴板快照。任一状态泄漏必须重新打开对应
实现缺陷。

## Photoshop 26.11.0 宿主证据

- 通过仓库 CLI 读取精确 `app.version=26.11.0`；MCP RPC 失败不再视为 Photoshop Host 不可用。
- C15 在 16×16 纯红、未保存 RGB 临时文档上连续两次采集 Saturation 与 Brightness；两者均返回
  `readState=ok`、一个 256-bin histogram、仅 bin 255 非零且总计 256 pixels，序列化结果重复稳定。
- `check --path qa/color_threshold_value --json` 使用 `minimum=0`、`maximum=254`，channel 4 与 channel 5
  均返回 `fail`、`error=0`，证明 Manifest 参数、Collector、Checker 与结果序列化链路一致。
- 采集前后临时源文档保持 1 个图层、3 个通道、history 5、未保存、无选择区，活动图层/通道和 RulerUnits /
  TypeUnits 不变；每次隔离副本均已关闭，测试临时文档最终无保存关闭，文档数恢复为 0。
- 未操作用户文档和文件。剪贴板没有可读 DOM 快照；实现和构建产物中不存在 copy/paste 调用。

## 离线验证

本轮使用 Node.js 24 执行工作区、Node 类型、ExtendScript 类型、测试、全部 Package 校验、两次确定性构建与
两次确定性打包；构建树和 ZIP 的 SHA-256 分别保持一致。测试覆盖 19 个 `actual` 守卫、结构化 Select、参数
边界/关系、executor 未调用、evidence、Unicode、C08/C19 字符矩阵、C15 边界及 C09 Provider 路径。

| 证据 | 结果 |
| --- | --- |
| Runtime | Node.js `24.15.0`；pnpm `11.22.0` |
| Node 测试 | 52/52 通过 |
| Package 校验 | 19 个 QA Package 与 2 个 example Package 全部通过 |
| 两次构建树 SHA-256 | `719664b2b2e38a3b7244448f7b87b242e5f2d0238860af200f0b88a5b0cc4c16` |
| 两次 ZIP SHA-256 | `7c93215e58ebf095c325706337bd5e749cc176d110e54402db909f7a7dfcc34b` |

离线通过仅证明 Schema、Host、Checker、构建和打包契约一致，不证明 Photoshop DOM 或 Action Manager 在某个
具体 Host 版本上运行成功。

## 后续工作

1. 准备 Windows Photoshop v23～v27 的可复现实例，记录每个实例精确 `app.version`。
2. 执行 C01～C19 严格矩阵及 C15/C17/C18 状态快照，成功版本再写入各 Package `testedVersions`。
3. 新建后续审计记录封账 P2-06；不回写本记录或 2026-08-24 历史报告。
4. 仅在 Package/Host 获得独立发布边界后重新评估 actual sidecar 和契约迁移。
