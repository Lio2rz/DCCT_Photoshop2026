# 开发实践
<!-- BEGIN: auto-generated -->

> 状态：目标设计。本页定义跨章节的落地顺序，不重复保存 Runtime 规则、源码树、流程图、Schema 示例或迁移策略。

## 单一事实来源

- Runtime 源码隔离、ExtendScript ES3、UXP 状态修改和非交互规则见[代码规则](../../code-guidelines/code-guidelines.md)。
- ExtendScript、UXP Script 与 UXP Plugin 的开发和 Build Pipeline 见[开发](../../development/development.md)。
- Runtime 对应的编辑、构建、调试与打包工具见[工具链](../../development/engineering-baseline/toolchain.md)。
- ExtendScript 与 UXP 的源码组织、共享代码边界和 `src/` / `dist/` 职责见[代码组织](../../code-guidelines/code-organization.md)。
- 目标源码树、自包含 ExtendScript 产物和四类 Artifact 结构见[工程骨架](../../development/engineering-baseline/project-scaffold.md)。
- `interactive`、Runtime Entry、Manifest 与兼容性字段见[配置](../../getting-started/configuration.md)。
- ExtendScript Execute Pipeline 与 Script Execution Contract 的时序见[时序图](../../structures/uml/sequence-diagram.md)。
- ExtendScript → UXP 的 Contract 复用、Forward Compatibility 和 Runtime 切换约束见[ExtendScript 到 UXP 的迁移](extend_script-to-uxp-migration.md)。

## Capability 优先的实现顺序

1. 先定义稳定的 Capability ID、Request / Result Contract、错误码和行为测试。
2. 再选择独立的 `runtime.type`，不得以目录路径或文件扩展名代替 Runtime Resolution。
3. 只在对应 Runtime 源码树内实现 Photoshop DOM、File API、Module System、Async Model、UI 与执行机制。
4. 根据目标 Runtime 运行 Schema、Build 与 Contract Test，再通过对应 Package 阶段生成 `dist/`。
5. 在声明的 Photoshop `testedVersions` 上执行 Host Test；IDE 和离线构建成功不能替代 Host Test。
6. 任何发行产物问题都回到 `src/` 修复并重新 Build / Package，不直接修改 `build/` 或 `dist/`。

## Runtime 边界复核

实现或评审时逐项确认：

- `.jsx` 通过 `DoJavaScript` 的源码字符串模式或 `DoJavaScriptFile` 的文件路径模式执行。
- `.psjs` 只使用已确认的 Photoshop / UDT 入口，不伪造外部执行 API。
- `.ccx` 进入 Package / Install / Load 生命周期，不当作 Script Artifact。
- Creative Cloud Desktop 安装成功不等于插件命令已经执行。
- `apiVersion: 2` 插件修改 Photoshop state 时进入 `executeAsModal`。
- `package.metadata.json`、npm `package.json` 与 Adobe `manifest.json` 各自保持单一职责。

详细证据与限制见[技术难点](../../technical-challenges/technical-challenges.md)和[参考资料](../../appendices/references/references.md)。

<!-- README source routed to authoritative chapters: L1184-L1420, L1644-L1834 -->
<!-- END: auto-generated -->
