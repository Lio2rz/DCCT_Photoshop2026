# 集成测试
<!-- BEGIN: auto-generated -->

> 状态：目标设计。集成测试覆盖跨组件 Contract 和真实 Photoshop Host；尚不宣称已建立自动化 Host 测试环境。

## Contract Test

统一 Script Execution Contract 与成功/失败 JSON 示例由[开发](../development/development.md)维护，其调用时序由[时序图](../structures/uml/sequence-diagram.md)维护。集成测试只消费该 Contract，不重复定义。

Contract Test 验证：

```text
Arguments
Result
Errors
Serialization
```

不得允许不同 Script 自行定义完全不同的返回协议。ExtendScript 与未来 UXP 实现应共享 Capability ID、Request/Result Contract、错误码和行为测试，但不共享 Runtime Code。

## Photoshop Host Test

在实际 Photoshop Version 中执行 Runtime Artifact。Host Test 至少覆盖：

- `.jsx` 源码字符串通过 `DoJavaScript` 执行，或 `.jsx` 文件路径通过 `DoJavaScriptFile` 执行。
- `.psjs` 通过已确认的 Photoshop 或 UDT 入口运行/调试；不使用伪造的外部调用 API。
- `.ccx` 安装成功只证明插件安装完成，不等价于插件命令已经执行。
- `apiVersion: 2` 插件修改 Photoshop state 时正确进入 `executeAsModal`。
- 每个声明的 `testedVersions` 都有独立 Host Test 记录。

`DoJavaScript` 与 `DoJavaScriptFile` 的参数语义依据：`cep-resources@ab5e4e3e53a42fad08e1225a22a991bb1ffe73f6:Documentation/Product specific Documentation/Photoshop Scripting/photoshop-vbs-ref-2020.pdf#p.18`。

Modal 行为依据：`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/ps-reference/media/executeasmodal.md#L4-L19`。

<!-- README source: L1644-L1683, L1914-L1929 -->
<!-- END: auto-generated -->
