# QA Rule Packages
<!-- BEGIN: auto-generated -->

`extend_script/src/qa` 包含 C01–C19 Photoshop QA Rule Package。每个 Package 都由一个 ES3 JSX Collector、
`package.metadata.json` 和 `rule.json` 组成；Collector 在 Photoshop 内采集事实，Node Rule Host 根据注册的
Checker 生成最终状态和英文结果文案。

## 兼容性边界

全部 QA Metadata 与 Rule Manifest 的最低 Host 版本均为 Photoshop 13.0，平台声明为 Windows。这表示当前
结构允许在 13.0 及更高版本尝试执行，不代表每个 DOM 或 Action Manager 路径已经严格兼容。Photoshop
13、21、22 属于支持范围，但没有 `testedVersions` 实机证据；C15、C17、C18 尤其需要对应 Host 测试。

## Package 索引

| Item | Package | Category | 参数 | 副作用类别 |
| --- | --- | --- | --- | --- |
| C01 | [ext_is_lowercase](ext-is-lowercase.md) | File | 无 | 只读 |
| C02 | [ps_version](ps-version.md) | Host | `psVersion_option`，默认 CC2026 | 只读 |
| C03 | [resolution_check](resolution-check.md) | Document | `resolutionCheck_int=2048` | 单位收敛 |
| C04 | [color_mode_check](color-mode-check.md) | Color | mode、bit 必填 | 只读 |
| C05 | [alpha_bit_count](alpha-bit-count.md) | Channel | 无 | 只读 |
| C06 | [background_exist](background-exist.md) | Layer | 无 | 只读 |
| C07 | [total_layers](total-layers.md) | Layer | 无 | 只读 |
| C08 | [layer_naming_check](layer-naming-check.md) | Naming | 无 | 只读 |
| C09 | [layer_naming_meaning_check](layer-naming-meaning-check.md) | Naming | 无 | 只读、依赖 Host lexicon |
| C10 | [layer_nameing_copy_check](layer-nameing-copy-check.md) | Naming | 无 | 只读 |
| C11 | [has_empty_layer](has-empty-layer.md) | Layer | 无 | 只读 |
| C12 | [has_hidden_layer](has-hidden-layer.md) | Layer | 无 | 只读 |
| C13 | [has_over_size_layer](has-over-size-layer.md) | Layer | 无 | 只读 |
| C14 | [zero_fill_opacity_layer](zero-fill-opacity-layer.md) | Layer | 无 | 只读 |
| C15 | [color_threshold_value](color-threshold-value.md) | Color | channel 必填，min/max 默认 40/239 | 临时副本/图层/通道并恢复 |
| C16 | [is_tga_rle](is-tga-rle.md) | File | 无 | 只读文件字节 |
| C17 | [is_gray](is-gray.md) | Color | 无 | 临时调整层/通道并恢复 |
| C18 | [has_transparency_pixel](has-transparency-pixel.md) | Transparency | 无 | 临时文档副本并关闭 |
| C19 | [naming_with_space](naming-with-space.md) | File | 无 | 只读 |

## 共享 Collector 原语

`qa/_shared` 不是 Package，只包含被至少三个 Collector 使用的中性函数：

- `collector_result.jsxinc`：按键排序的 ES3 稳定 JSON 序列化与 `{actual,evidence}` 包装。
- `document.jsxinc`：活动文档检查、UnitValue 转像素、文件名拆分。
- `layer_tree.jsxinc`：稳定节点和 T1 图层树遍历。
- `histogram.jsxinc`：T2 首个可读图层直方图和 256-bin 数组复制。

T1 对每个容器先按 0-based 顺序访问全部 ArtLayer，再访问全部 LayerSet，最后按 LayerSet 顺序递归。
节点使用 `{containerPath, objectType, index, name}`；身份由容器索引路径、对象类型和同类索引组成，名称只作
展示。T2 临时显示候选 ArtLayer、读取首个成功的直方图，并在 `finally` 恢复原可见状态。

当前 19 个 QA Collector 的 `evidence` 都是空数组。违规对象的最终 `node` 由 Checker 从 `actual` 中提取，
Collector 不生成展示字段。

## Photoshop API 分类与证据

每个 Check 页面都包含独立的“Photoshop API 契约”，并按以下边界描述调用：

- **Photoshop DOM**：`Application`、`Document`、`ArtLayer`、`LayerSet`、`Channel`、`Selection`、
  `Preferences` 等 JSX 对象；页面同时给出需求中的 COM PascalCase 对应项。
- **ExtendScript Runtime**：`UnitValue` 与 `File` 等宿主 JavaScript 能力。它们不是 Photoshop DOM，
  但负责像素规范化和 C16 的二进制读取。
- **Action Manager**：只有高层 DOM 无法表达的路径使用 `executeAction`。当前是 C15 的 `HsbP` 事件与
  C17 的 Black & White 调整层描述符；C18 只使用 DOM，不使用 UXP `batchPlay`。
- **Rule Host**：正则、版本标签、阈值、命名判定和最终文案均属于 Node Checker，不是 Photoshop API。
- **共享 helper**：`qaActiveDocument`、T1、T2、`qaPixels` 等只是仓库函数；各页面会继续列出其内部实际
  访问的 Photoshop/ExtendScript API，不把 helper 名称当成外部接口。

主要资料基线为 *Adobe Photoshop JavaScript Object Reference 2020*：Application pp.45–47、ArtLayer
pp.55–56、Channel(s) pp.74–76、Document pp.90–95、LayerSet pp.131–132、Preferences pp.160–163、
Selection pp.168–170、常量 pp.200–214、Event ID pp.218–225。`UnitValue` 与 `File` 参考
*JavaScript Tools Guide CC* pp.43、53–55、232；Action Manager 取证流程参考 *Photoshop Scripting Guide
2020* pp.81–83。

仓库的 `extend_script/typings/*.d.ts` 用于 ES3/IDE 检查，文档基线是 Photoshop 2020；它们不是运行时
polyfill，也不能证明 Photoshop 13/21/22 的严格兼容性。Action Manager 描述符、组件通道直方图和异常语义
仍以目标 Host 的 ScriptListener/COM 对拍结果为最终证据。

## 参数请求

请求按 Rule ID 分组，所有当前参数都是数值或 select 索引：

```json
{
    "schemaVersion": 1,
    "parameters": {
        "photoshop.qa.color_mode_check": {
            "colorModeCheck_mode_option": 1,
            "colorModeCheck_channel_option": 0
        },
        "photoshop.qa.color_threshold_value": {
            "channel": 0
        }
    }
}
```

```powershell
pnpm cli -- build extend_script
pnpm cli -- check extend_script --request request.json --json
```

## 幂等边界

- C01–C02、C04–C14、C16、C19 只读。
- C03 把 RulerUnits 与 TypeUnits 设置为像素且不恢复；这是收敛副作用，重复执行不再产生新差异。
- C15、C17、C18 使用对象引用跟踪临时对象，并在 `finally` 恢复活动文档、图层、选区和可见性；允许产生
  Photoshop 历史记录，但不能遗留文档、图层或通道。
- C09 缺少目标语言和 `en-US` 词典能力时在执行 Collector 前返回 `capabilityUnavailable`；Provider 可用时
  Collector 返回完整名称事实，再由异步 Checker 生成 pass/fail/error。

<!-- END: auto-generated -->
