# Example Packages
<!-- BEGIN: auto-generated -->

`extend_script/src/example` 提供用于学习 Package 生命周期的最小示例。这些 Package 会参与发现、校验和构建，
也可以被显式执行或检查，但聚合发行 `extend_script.zip` 时会排除整个 `example` 组。

| Package | 类型 | 作用 |
| --- | --- | --- |
| [hello_world](hello-world.md) | 交互式普通 Package | 在 Photoshop 中显示 `hello world!` |
| [host_result_rule](host-result-rule.md) | 非交互式 Rule Package | 采集 Host 版本并由外部 Checker 执行版本断言 |

示例源码故意保持最小化。它们用于说明 JSX、Metadata 与 Rule 的职责边界，不应被复制为生产 QA 规则的业务
实现。

```powershell
pnpm cli -- validate extend_script --path example/hello_world
pnpm cli -- build extend_script --path example/hello_world
pnpm cli -- execute extend_script --path example/hello_world
```

Rule Example 不会被无选择器的批量 `check` 自动执行；需要通过 `--path` 或 Package ID 显式选择。

<!-- END: auto-generated -->
