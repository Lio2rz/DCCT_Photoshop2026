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

## 执行负载

入口是一个立即执行函数，只调用：

```javascript
alert("hello world!");
```

它不读取活动文档，不接收 `__dcctoolArguments`，也不返回结构化 Collector JSON，因此没有 `actual` 或
`evidence` 负载。由于 Metadata 明确声明 `interactive: true`，外部宿主必须等待用户关闭 Photoshop Alert
后才能收到执行完成结果。

## `#target` 与宿主

该 JSX 没有 `#target photoshop`。通过本仓库执行时，外部进程已经连接 `Photoshop.Application`，并调用该
COM 对象的 `DoJavaScriptFile`，因此目标应用没有歧义。若从会同时调度多个 Adobe 应用的独立 ExtendScript
环境运行，可根据该环境的调度要求添加目标指令；这不改变 Package Metadata 的 Host 声明。

## 执行

```powershell
pnpm cli -- build extend_script --path example/hello_world
pnpm cli -- execute extend_script --path example/hello_world
```

此 Package 没有 `rule.json`，不能使用 `check` 求值，也不会进入 `extend_script.zip`。

<!-- END: auto-generated -->
