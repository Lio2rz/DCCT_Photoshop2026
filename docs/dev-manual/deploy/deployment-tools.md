# 部署工具
<!-- BEGIN: auto-generated -->

> 状态：Adobe 工具边界。仓库不实现 UXP Package 或 Install 调用。

## UXP Developer Tool

UXP Plugin 的 VS Code、TypeScript、Node、Manifest、UDT 与 `.ccx` 工具链由[工具链](../development/engineering-baseline/toolchain.md)维护；Manifest v5 的字段、能力和版本边界由[配置](../getting-started/configuration.md)维护。

本页只保留 UDT 与 Creative Cloud Desktop 的职责边界：开发期使用 UDT `Load` / `Debug`；需要发布时，
在 UDT 中创建 `.ccx`。Adobe 对 UDT 创建、加载、调试和打包能力的依据为
`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/devtool/index.md#L4-L4`。

## Creative Cloud Desktop

安装由 Creative Cloud Desktop 的用户界面完成，不由仓库 CLI 自动调用：

```mermaid
sequenceDiagram
    participant Developer
    participant UDT as UXP Developer Tool
    participant CCD as Creative Cloud Desktop
    participant PS as Photoshop
    participant UXP as UXP Runtime

    Developer->>UDT: Package Plugin
    UDT-->>Developer: .ccx
    Developer->>CCD: Install .ccx
    CCD-->>Developer: Success / Failure
    PS->>UXP: Load installed Plugin
```

Adobe 的 Package 指南说明 `.ccx` 由 UDT 创建，双击后由 Creative Cloud 应用完成本地安装：
`uxp-photoshop@6edd63fc0565f6a807d89a98adec761fac9996aa:src/pages/guides/distribution/packaging-your-plugin/index.md#L4-L39`。
项目不实现 Installer、Registry、Install / Remove / List 命令，也不探测 Adobe 安装器路径。

<!-- README source: L1424-L1517 -->
<!-- END: auto-generated -->
