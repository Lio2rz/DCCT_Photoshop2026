# Example Packages
<!-- BEGIN: auto-generated -->

`extend_script/src/example` 提供两个最小 Package，用来验证创建、构建和宿主消费边界。这些 Package 会参与
发现、校验和构建，但聚合发行 ZIP 固定排除整个顶层 `example` 组。

| Package | 类型 | 可 Execute | 可 Check | 作用 |
| --- | --- | --- | --- | --- |
| [hello_world](hello-world.md) | 普通 Package | 是 | 否 | 显示 Photoshop Alert |
| [host_result_rule](host-result-rule.md) | Rule Package | 是 | 是 | 采集并判断 Host 版本 |

两个示例都可以显式 Execute。只有包含 `rule.json` 的 `host_result_rule` 可以 Check；对 `hello_world` 使用
Check 会返回 `RULE_NOT_FOUND`。

```powershell
pnpm cli -- validate extend_script --path example/hello_world
pnpm cli -- build extend_script --path example/hello_world
pnpm cli -- execute extend_script --path example/hello_world
```

示例用于说明文件和宿主职责，不应直接复制为生产 QA 业务实现。新 Package 应先阅读
[ExtendScript 权威指南](../extend-script.md)，特别是当前 Create 只生成普通骨架以及 Rule Package 仍需注册
Checker/actual guard 的边界。

<!-- END: auto-generated -->
