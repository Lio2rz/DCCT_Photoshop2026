# QA Rule Packages
<!-- BEGIN: auto-generated -->

`extend_script/src/qa` 包含 C01–C19 共 19 个 Photoshop QA Rule Package。每个 Package 都由一个 ES3 JSX
Collector、`package.metadata.json` 和 `rule.json` 组成。Collector 在 Photoshop 内采集事实，Node Rule Host
使用注册的 Checker 和 actual guard 生成最终状态与英文结果文案。

## 兼容性与证据

全部 QA Metadata 的最低 Host 版本为 Photoshop 13.0，Rule Manifest 声明 Windows 平台。这是可执行范围
声明，不等于所有版本都经过实机验证。

- C15 Metadata 已记录 Windows Photoshop `26.11.0` 宿主实测。
- C17、C18 具有离线成功/异常清理测试，但没有 `testedVersions` 实机证据。
- Photoshop v23～v27 严格矩阵仍未完成；未测试版本保持“声明支持但未验证”。
- 类型检查、测试、Validate 和 Build 只能作为离线证据。

## Package 索引

| Item | Package | Category | 参数 | Photoshop 状态 |
| --- | --- | --- | --- | --- |
| C01 | [ext_is_lowercase](ext-is-lowercase.md) | File | 无 | 只读 |
| C02 | [ps_version](ps-version.md) | Host | `targetMajorVersion=27` | 只读 |
| C03 | [resolution_check](resolution-check.md) | Document | `w=2048`、`h=2048` | 只读 |
| C04 | [color_mode_check](color-mode-check.md) | Color | `mode`、`bitsPerChannel` 必填 | 只读 |
| C05 | [alpha_bit_count](alpha-bit-count.md) | Channel | `bitsPerChannel=8` | 只读 |
| C06 | [background_exist](background-exist.md) | Layer | `expected=yes` | 只读 |
| C07 | [total_layers](total-layers.md) | Layer | `op=eq`、`count=1` | 只读 |
| C08 | [layer_naming_check](layer-naming-check.md) | Naming | 无 | 只读 |
| C09 | [layer_naming_meaning_check](layer-naming-meaning-check.md) | Naming | Lexicon `en-US` | 只读 |
| C10 | [layer_nameing_copy_check](layer-nameing-copy-check.md) | Naming | 无 | 只读 |
| C11 | [has_empty_layer](has-empty-layer.md) | Layer | 无 | 只读 |
| C12 | [has_hidden_layer](has-hidden-layer.md) | Layer | 无 | 只读 |
| C13 | [has_over_size_layer](has-over-size-layer.md) | Layer | 无 | 只读 |
| C14 | [zero_fill_opacity_layer](zero-fill-opacity-layer.md) | Layer | 无 | 只读 |
| C15 | [color_threshold_value](color-threshold-value.md) | Color | `channel` 必填，`minimum=40`、`maximum=239` | 隔离副本 |
| C16 | [is_tga_rle](is-tga-rle.md) | File | 无；固定 RLE 检查 | 只读文件字节 |
| C17 | [is_gray](is-gray.md) | Color | 无 | 隔离副本与临时调整层 |
| C18 | [has_transparency_pixel](has-transparency-pixel.md) | Transparency | 无 | 隔离副本与临时图层 |
| C19 | [naming_with_space](naming-with-space.md) | File | 无 | 只读 |

C15、C17、C18 的选择区、活动图层、活动通道和临时历史仅存在于副本文档；副本始终在 `finally` 中关闭，
原文档不应增加图层、通道或历史记录。

## 共享 Collector 原语

`qa/_shared` 不是 Package，只包含被多个 Collector 使用的中性函数：

- `collector_result.jsxinc`：稳定 ES3 JSON 序列化、`qaResult` 和结构化 `qaFact`。
- `document.jsxinc`：活动文档检查、`qaPixel` 像素转换和文件名拆分。
- `layer_tree.jsxinc`：稳定节点与 T1 图层树遍历。
- `histogram.jsxinc`：T2 首个可读图层直方图和 256-bin 数组复制。

T1 对每个容器先按 0-based 顺序访问 ArtLayer，再访问 LayerSet，最后按 LayerSet 顺序递归。节点使用
`{containerPath,objectType,index,name}`；身份由容器路径、对象类型和同类索引组成，名称仅供展示。

T2 临时显示候选 ArtLayer、读取首个成功的直方图，并在 `finally` 恢复该图层可见状态。当前 QA Collector
都至少返回一个 `fact` evidence；最终 `node` 仍由 Checker 从 `actual` 提取。

## Photoshop API 分类

- **Photoshop DOM**：`Application`、`Document`、`ArtLayer`、`LayerSet`、`Channel`、`Selection` 等对象。
- **ExtendScript Runtime**：`UnitValue`、`File` 和 ES3 语言能力。
- **Action Manager**：C15 的 HSB 转换和 C17 的 Black & White 调整层。

当前 QA JSX 不访问 `app.preferences`、`rulerUnits` 或 `typeUnits`。离线类型声明只证明编译期名称可解析，
具体 DOM 或 Action Manager 行为仍需要目标 Photoshop Host 证据。

## 参数请求

Check Request 使用语义值，不使用旧参数别名或 select 索引：

```json
{
  "schemaVersion": 1,
  "parameters": {
    "photoshop.qa.color_mode_check": {
      "mode": 2,
      "bitsPerChannel": 8
    },
    "photoshop.qa.color_threshold_value": {
      "channel": 4,
      "minimum": 40,
      "maximum": 239
    }
  }
}
```

Host 在执行 JSX 前处理默认值、`RULE_PARAMETER_REQUIRED`、`RULE_PARAMETER_TYPE`、
`RULE_PARAMETER_RANGE`、`RULE_PARAMETER_UNKNOWN` 和 `RULE_PARAMETER_RELATION`。C15 的 `minimum`、
`maximum` 限制为 0～255 整数并要求 `minimum <= maximum`。

C09 在参数之后执行 Lexicon 能力预检。没有目标语言或 `en-US` Provider 时返回
`skip/capabilityUnavailable`，不调用 Photoshop；Provider 调用失败或响应不完整时返回
`error/LEXICON_LOOKUP_FAILED`。

## Collector 与 Checker 契约

Collector 返回稳定 JSON 字符串：

```json
{
  "actual": {},
  "evidence": [
    {
      "kind": "fact",
      "source": "Document.example",
      "value": "example"
    }
  ]
}
```

Host 先验证 `actual/evidence` 外形，再调用 Checker 注册项的 `validateActual`。缺失字段、错误类型、非有限数字
或非法数组项统一返回 `error/COLLECTOR_CONTRACT_INVALID`，不得通过空字符串、零值或隐式转换继续判定。

## 幂等与状态恢复

- C01–C14、C16、C19 对 Photoshop 状态只读；C16 只读取当前保存文件的三个 TGA Header 字节。
- C15、C17、C18 只在隔离副本内产生临时历史，并在成功或异常路径关闭副本、不保存。
- Collector 输出、evidence、节点顺序和 Checker 结果必须在相同输入下稳定。
- 任何类型检查或离线异常注入都不能替代 Photoshop 目标版本的状态快照验证。

<!-- END: auto-generated -->
