# hello_world
<!-- BEGIN: auto-generated -->

## 身份与文件

| 项目 | 值 |
| --- | --- |
| Package | `example/hello_world` |
| Capability ID | `photoshop.example.hello_world` |
| Entry | `hello_world.jsx` |
| Host | Photoshop 23.0 及以上 |
| Interactive | `true` |
| Rule | 无 |
| Arguments | 无 |

源码：[JSX](../../../../../extend_script/src/example/hello_world/hello_world.jsx) ·
[Metadata](../../../../../extend_script/src/example/hello_world/package.metadata.json)

## 执行行为

入口只调用：

```javascript
alert("hello world!");
```

它不读取活动文档、不接收 `__dcctoolArguments`，也不返回 Collector JSON。Metadata 声明
`interactive: true`，外部宿主必须等待用户关闭 Alert 才能收到同步执行结果。

该入口没有 `#target photoshop`。仓库执行器已经通过 `Photoshop.Application` COM 调用
`DoJavaScriptFile`，目标应用没有歧义。Create 命令当前生成的普通骨架会包含 `#target photoshop`，因此本示例
不是脚手架输出的逐字快照，只是最小普通 Package。

## 构建与执行

```powershell
pnpm cli -- build extend_script --path example/hello_world
pnpm cli -- execute extend_script --path example/hello_world
```

此 Package 没有 `rule.json`，不能使用 Check，也不会进入发行 ZIP。正式验收必须使用 `--path` 或 `--id`；
`execute --file` 会绕过 Package Schema、Host 范围和构建新鲜度检查，只适合诊断。

<!-- END: auto-generated -->
