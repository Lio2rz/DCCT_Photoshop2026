# 测试
<!-- BEGIN: auto-generated -->

> 状态：目标设计。仓库当前没有可证明已运行的测试实现；本文定义迁移自根 `README.md` 的验证与测试要求。

## 构建前验证

Build 前至少验证：

```text
Package Directory
package.metadata.json
schemaVersion
Capability ID
Runtime Type
Runtime Entry / Manifest
Package Version
Host Compatibility
Duplicate Runtime Implementation
Localization
Output Structure
```

对于 UXP Plugin：

```text
package.metadata.json.version
```

必须与：

```text
manifest.json.version
```

保持一致。

对于 Script：

```text
runtime.entry
```

对于非 `example` 组的可发行 Script，必须在最终 Distribution ZIP 的对应 `<group>/<package>/` 中存在。

## 四层测试模型

```mermaid
flowchart LR
    Schema["Schema Tests"]
    Build["Build Tests"]
    Contract["Contract Tests"]
    Host["Photoshop Host Tests"]

    Schema --> Build --> Contract --> Host
```

四层职责依次为：

1. Schema Tests：验证元数据与请求/结果格式。
2. Build Tests：验证源码能生成预期发行布局。
3. Contract Tests：验证参数、结果、错误和序列化语义。
4. Photoshop Host Tests：在真实 Photoshop 版本中验证 Runtime Artifact。

Host Test 是 Runtime Compatibility 的最终依据；IDE 识别、类型检查或离线构建成功不能替代 Host Test。

## 测试记录要求

目标测试报告至少记录：

```text
Capability ID
Runtime Type
Package Version
Photoshop Version
Operating System
Artifact Hash
Test Layer
Result
Failure Details
```

`host.minVersion` 表示声明的最低兼容版本，`testedVersions` 表示实际完成测试的版本；二者不得互相替代。

<!-- README source: L1838-L1892, L1925-L1929, L2071-L2097 -->
<!-- END: auto-generated -->
