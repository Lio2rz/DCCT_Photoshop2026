# C18 has_transparency_pixel
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/has_transparency_pixel` / `photoshop.qa.has_transparency_pixel` |
| Checker | `photoshop.qa.hasTransparencyPixel` |
| Category / Severity / Target | `Transparency` / `Warning` / `document` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/has_transparency_pixel/has_transparency_pixel.jsx) ·
[Metadata](../../../../../extend_script/src/qa/has_transparency_pixel/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/has_transparency_pixel/rule.json)

## Photoshop API 契约

### 临时文档与图层 DOM

- `original.duplicate(undefined, true)` 对应 COM `Document.Duplicate` 的 merge-layers-only 语义；全部写操作
  发生在该临时副本。
- `app.activeDocument`、`duplicate.activeLayer` 与 `duplicate.layers[0]` 选择副本的合成基础层；
  `isBackgroundLayer = false` 尝试把背景转换为普通层，Host 不允许时捕获该异常。
- `ArtLayer.duplicate()` 创建差集层和填充层；`blendMode` 设置为 `BlendMode.DIFFERENCE` / `NORMAL`，
  `fillLayer.move(baseLayer, ElementPlacement.PLACEAFTER)` 把填充层放到基准层之后，形成
  Difference 层 → 基准层 → 填充层的叠放关系。
- `Selection.selectAll()`、`fill(SolidColor)`、`deselect()` 依次填入白、黑、红、绿、蓝五色。
- `SolidColor.rgb.red/green/blue` 是 0–255 的 RGB 分量；每种颜色都重新创建对象，不依赖前景色。
- `Document.histogram` 复制为 256-bin 数组。T2 临时调整候选层可见性并在读取后恢复。
- `duplicate.close(SaveOptions.DONOTSAVECHANGES)` 在 `finally` 关闭副本，随后恢复原 `activeDocument`。

本项完全使用 Photoshop DOM，不调用 Action Manager。原文档的图层、通道和选择区不被修改；副本关闭后
五色填充、复制层与选择区一并消失。API 基线：*Photoshop JavaScript Object Reference 2020*
pp.55–64、90–95、168–170、200、204、213。

## 执行负载

Collector 创建原文档的合并副本，在副本中构造基准层、Difference 层和填充层，依次用白、黑、红、绿、蓝五种
颜色填充并读取五组合成直方图：

```json
{
    "actual": {
        "histograms": [[100, 0, 0], [100, 0, 0], [100, 0, 0], [100, 0, 0], [100, 0, 0]],
        "readState": "ok"
    },
    "evidence": [
        {
            "details": {"histogramCount": 5},
            "kind": "fact",
            "source": "Document.compositeHistogram",
            "value": "ok"
        }
    ]
}
```

真实每组直方图固定 256 bins。任一颜色无法得到可读直方图时停止并返回
`readState=noReadableLayer`。

## Checker 判定

每组直方图忽略 bin 0，检查 bins 1–255。任一组存在大于 0 的计数即判定含透明像素，返回 `fail/warn`；
五组都只有 bin 0 时返回 `pass/right`。直方图不可用返回 `HISTOGRAM_UNAVAILABLE`。

Manifest 的 target 是 document，Checker 使用格式无关的文档术语。它检查 Photoshop 当前渲染文档中的透明
像素，不依赖文件扩展名或保存状态，因此同样适用于未保存文档、PSD、PNG、TGA 等 Photoshop 可打开的文档。
本规则不读取磁盘文件，也不验证 PNG/TGA 编码、导出选项或目标格式最终是否保留透明通道。

## 状态与清理

所有选择、填色、复制层和 Difference 运算都发生在副本。`finally` 会以不保存方式关闭副本，并把活动文档恢复
为原文档。原文档不应遗留图层、通道或选择区变化；中途异常也必须关闭副本。

该流程的最终可见状态和返回 JSON 应幂等。Photoshop 26.11.0 `zh_CN` 宿主实测：未保存的 16×16
全白不透明文档返回 `pass/right` 和 `The document is opaque.`；一半黑色、一半透明的未保存文档返回
`fail/warn` 和 `The document contains transparent pixels.`。两条路径都关闭临时合并副本和审计文档，
并恢复测试前的活动文档。

```powershell
pnpm cli -- build extend_script --path qa/has_transparency_pixel
pnpm cli -- check extend_script --path qa/has_transparency_pixel --json
```

<!-- END: auto-generated -->
