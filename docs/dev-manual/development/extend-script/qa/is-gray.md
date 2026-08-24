# C17 is_gray
<!-- BEGIN: auto-generated -->

## 身份与规则

| 项目 | 值 |
| --- | --- |
| Package / ID | `qa/is_gray` / `photoshop.qa.is_gray` |
| Checker | `photoshop.qa.isGray` |
| Category / Severity / Target | `Color` / `Error` / `document` |
| Host / Interactive | Photoshop 13.0 及以上 / `false` |
| 参数 | 无 |

源码：[JSX](../../../../../extend_script/src/qa/is_gray/is_gray.jsx) ·
[Metadata](../../../../../extend_script/src/qa/is_gray/package.metadata.json) ·
[Rule](../../../../../extend_script/src/qa/is_gray/rule.json)

## Photoshop API 契约

### DOM 与状态恢复

- `Document.selection`、`channels`、`activeLayer` 与 COM 同名对象/属性对应。选择区通过临时
  `Channel` 的 `add/store/load/remove` 往返保存；无选择区则在结束时保持 deselected。
- 临时调整层被移动到 `Document.layers[0]` 之前，使用 `ElementPlacement.PLACEBEFORE`，再设置
  `BlendMode.DIFFERENCE`。`ArtLayer.remove()` 在 `finally` 删除该对象引用。
- `Document.histogram` 是合成通道的 256-bin 只读数组。T2 选择首个可读取直方图的 ArtLayer，并恢复其
  `visible` 与文档 `activeLayer`。

### Action Manager 描述符

Photoshop DOM 没有按当前参数创建 Black & White 调整层的等价高层方法，因此 Collector 使用固定
ScriptListener 形态：

- `ActionReference.putClass(stringIDToTypeID("adjustmentLayer"))` 指向要创建的类。
- `ActionDescriptor.putInteger/putBoolean/putObject/putReference` 写入 R/Y/G/C/B/M 与 `useTint` 参数。
- `executeAction(charIDToTypeID("Mk  "), descriptor, DialogModes.NO)` 静默执行创建事件。
- `blackAndWhite`、`adjustmentLayer` 使用 string ID；`Mk  `、`Rd  ` 等使用保留空格的 char ID。

这些 ID 不是 UXP `batchPlay` 猜测值。*Photoshop Scripting Guide 2020* pp.81–83 说明应使用
ScriptListener 获取事件和类 ID；固定 Black & White 描述符仍需在 Photoshop 13/21/22 等目标 Host 实测。
DOM 基线：*Photoshop JavaScript Object Reference 2020* pp.74–76、90–92、131、168–170、200、204。

## 执行负载

Collector 使用固定 ScriptListener ActionDescriptor 创建 Black & White 调整层：R/Y/G 权重为 100，C/B/M 为
0，关闭 Tint。临时层移动到顶部并设置 Difference BlendMode，然后通过 T2 读取合成直方图。

```json
{
    "actual": {
        "histogram": [1200, 0, 0],
        "readState": "ok"
    },
    "evidence": []
}
```

真实直方图固定 256 bins。无可读图层时 `readState=noReadableLayer` 且 histogram 为空数组。

## Checker 判定

忽略 bin 0，只检查 bins 1–255。全部为 0 时表示原图与黑白转换没有差异，返回 `pass/right`；任一 bin 计数
大于 0 时返回 `fail/error`。直方图不可用则返回 `HISTOGRAM_UNAVAILABLE`。

## 状态与清理

Collector 保存活动图层和选择区；有选择区时存入临时通道。结束时删除 Black & White 临时层和选择区通道，
恢复原活动文档、活动图层及选择区。清理位于 `finally`，异常不能遗留持久对象。

最终可见状态应幂等，但历史记录可能增加。固定 ActionDescriptor 必须在目标 Photoshop Host 上实测；离线构建
和类型检查只证明代码结构。

```powershell
pnpm cli -- build extend_script --path qa/is_gray
pnpm cli -- check extend_script --path qa/is_gray --json
```

<!-- END: auto-generated -->
