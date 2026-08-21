# 单元测试
<!-- BEGIN: auto-generated -->

> 状态：目标设计。此处的“单元测试”覆盖不依赖 Photoshop Host 的 Schema 与 Build 规则；尚不宣称已有测试代码。

## Schema Test

验证：

```text
package.metadata.json
manifest.json
Request / Result Schema
```

最小断言包括：

- `package.metadata.json` 可以解析，且 `schemaVersion`、`id`、`version`、`runtime.type` 合法。
- 非 `example` 组 Script 的 `runtime.entry` 存在于最终 Distribution ZIP 的对应 Package Root 下。
- Plugin 的 `runtime.manifest` 指向构建输入中的 Adobe `manifest.json`。
- 同一 `(id, runtime.type)` 不出现重复实现。
- `displayName` 等本地化字段结构一致。
- UXP Plugin 的 `package.metadata.json.version` 与 `manifest.json.version` 一致。

## Build Test

验证：

```text
Source
    →
Expected Distribution Layout
```

Build Test 应覆盖四类目标 Artifact：

```text
ExtendScript source
    → .jsx + package.metadata.json

UXP Script source
    → .psjs + package.metadata.json

UXP Plugin source
    → .ccx + package.metadata.json

UXP Hybrid source
    → .ccx + package.metadata.json
```

还必须验证：

- `dist/` 能从 `src/` 重建，测试不得依赖手工修改后的 `dist/`。
- ExtendScript 最终 Artifact 不依赖源码树中的 `_shared/`、`lib/` 或 `typings/` 相对路径。
- Script Package 尽可能 Self-contained。
- UXP Script 不进入 `.ccx` 或 Creative Cloud Desktop 安装流程。
- `.ccx` 被视为可安装插件包，而不是可执行脚本。

<!-- README source: L1840-L1876, L1894-L1912, L1933-L1995 -->
<!-- END: auto-generated -->
