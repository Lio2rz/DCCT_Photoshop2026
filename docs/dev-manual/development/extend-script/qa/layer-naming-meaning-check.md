# C09 layer_naming_meaning_check
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/layer_naming_meaning_check` / `photoshop.qa.layer_naming_meaning_check` |
| Checker | `photoshop.qa.layerNamingMeaningCheck` |
| Category / Severity / Target | `Naming` / `Warning` / `layers` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/layer_naming_meaning_check/layer_naming_meaning_check.jsx) ·
[Metadata](../../../../../extend_script/src/qa/layer_naming_meaning_check/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/layer_naming_meaning_check/rule.json)

## Photoshop API 契约

- 图层采集使用 `Document/LayerSet.artLayers`、`Document/LayerSet.layerSets`、集合 `length` 与 0-based
  `collection[index]`，对应 COM 的两类子集合、`Count` 和 `Item(index)`。
- 名称读取使用 `ArtLayer.name` / `LayerSet.name`，对应 COM `ArtLayer.Name` / `LayerSet.Name`。
- 节点仍按 T1 的“ArtLayer → LayerSet → 递归”顺序建立，Collector 负载与 C08、C10 使用相同对象身份。
- “名称含义”需要的词典不是 Photoshop DOM、ExtendScript Runtime 或 Action Manager API；JSX 不访问词典、
  网络或文件系统，词典由外部 Rule Host 注入。

API 基线：*Photoshop JavaScript Object Reference 2020* pp.55–56、90–92、131。

## 执行负载

Collector 与 C08 相同，使用 T1 返回全部 ArtLayer 和 LayerSet 的 `{name,node}` 数组。采集过程仍然需要活动
文档，因此无活动文档时优先形成统一 Collector 执行错误。

```json
{
    "actual": [
        {
            "name": "body",
            "node": {
                "containerPath": [],
                "index": 0,
                "name": "body",
                "objectType": "artLayer"
            }
        }
    ],
    "evidence": [
        {"kind": "fact", "source": "Document.layerTree.names", "value": 1}
    ]
}
```

## Checker 状态

Rule 通过 `compatibility.requiredCapabilities` 声明一个结构化 `lexicon` 能力和目标 `languageTag`。允许的规范
标签为 `en-US`、`zh-CN`、`zh-TW`、`ja-JP`；当前 C09 显式使用 `en-US`。宿主行为如下：

- 目标语言 Provider 可用：将去重、稳定排序后的完整原始名称批量交给 Provider；宿主不预分词。
- 目标语言不可用但 `en-US` 可用：使用 `en-US` 并在 evidence 标记回退。
- 两者均不可用：执行 JSX 前返回 `skip/capabilityUnavailable`。
- Provider 抛出异常或返回错误语言、空版本、重复、缺少或额外名称：返回 `LEXICON_LOOKUP_FAILED`。
- 全部名称有意义：`pass/right`；任一名称无意义：`fail/warn`，所有对应图层或组节点进入 `node`。

Collector 返回名称数组和 `Document.layerTree.names` 的 `fact` evidence。词典 Provider 成功后，Checker 再追加
请求语言、实际语言、回退状态、词典版本、检查名称数量和未知词项的 `lexicon` evidence。Collector 仍然只读、
无临时对象。默认 CLI 不注入词典服务，因此独立运行 C09 会在执行 JSX 前稳定返回 capability skip；真实 API、
鉴权、缓存、超时和语言分词由外部 Host/Backend 实现。

```powershell
pnpm cli -- build extend_script --path qa/layer_naming_meaning_check
pnpm cli -- check extend_script --path qa/layer_naming_meaning_check --json
```

<!-- END: auto-generated -->
