# 目录结构
<!-- BEGIN: auto-generated -->

以下目录树是 README 定义的完整目标结构，不是当前文件系统快照。根 Workspace 配置已经落地；`schemas/`、
`src/` 中的 CLI、Runtime 源码、测试和构建输出仍需按
[骨架实现计划](../development/engineering-baseline/skeleton-implementation-plan.md)落地。

```text
photoshop/
├─ README.md
│
├─ docs/
│
├─ package.json
├─ pnpm-workspace.yaml
├─ pnpm-lock.yaml
├─ tsconfig.base.json
│
├─ schemas/
│  ├─ package-metadata.schema.json
│  └─ contracts/
│     ├─ request.schema.json
│     └─ result.schema.json
│
├─ src/
│  ├─ cli.ts
│  └─ commands/
│     ├─ build.ts
│     └─ validate.ts
│
├─ extend_script/
│  ├─ README.md
│  │
│  ├─ src/
│  │  ├─ _shared/
│  │  │  ├─ core/
│  │  │  │  └─ *.jsxinc
│  │  │  └─ photoshop/
│  │  │     └─ *.jsxinc
│  │  │
│  │  ├─ <group>/
│  │  │  ├─ _shared/
│  │  │  │  └─ *.jsxinc
│  │  │  │
│  │  │  ├─ <package_name_1>/
│  │  │  │  ├─ <package_name_1>.jsx
│  │  │  │  ├─ package.metadata.json
│  │  │  │  └─ lib/
│  │  │  │     └─ *.jsxinc
│  │  │  │
│  │  │  └─ <package_name_2>/
│  │  │     ├─ <package_name_2>.jsx
│  │  │     └─ package.metadata.json
│  │  │
│  │  └─ ...
│  │
│  ├─ typings/
│  │  ├─ extend_script.d.ts
│  │  └─ photoshop.d.ts
│  │
│  ├─ tests/
│  │
│  └─ dist/
│     └─ <group>/
│        └─ <package_name>/
│           ├─ <package_name>.jsx
│           └─ package.metadata.json
│
└─ uxp/
   ├─ README.md
   │
   ├─ scripts/
   │  ├─ src/
   │  │  └─ <group>/
   │  │     └─ <package_name>/
   │  │        ├─ <package_name>.ts
   │  │        └─ package.metadata.json
   │  │
   │  ├─ tests/
   │  │
   │  └─ dist/
   │     └─ <group>/
   │        └─ <package_name>/
   │           ├─ <package_name>.psjs
   │           └─ package.metadata.json
   │
   ├─ plugins/
   │  └─ <plugin_name>/
   │     ├─ package.metadata.json
   │     ├─ manifest.json
   │     ├─ package.json
   │     ├─ tsconfig.json
   │     ├─ src/
   │     ├─ tests/
   │     ├─ build/
   │     └─ dist/
   │        ├─ <plugin_name>.ccx
   │        └─ package.metadata.json
   │
   └─ hybrid/
      └─ <plugin_name>/
         ├─ package.metadata.json
         ├─ manifest.json
         ├─ package.json
         ├─ src/
         │  ├─ uxp/
         │  └─ native/
         ├─ tests/
         ├─ build/
         └─ dist/
            ├─ <plugin_name>.ccx
            └─ package.metadata.json
```

## 目录职责

- `docs/`：开发手册与其他项目文档。
- `schemas/`：目标 `package.metadata.json` 及请求、结果 Contract Schema；当前 README 只给出草案，不能据此宣称 Schema 已实现。
- `src/`：目标仓库级 TypeScript CLI 源码，入口为 `cli.ts`，子命令位于 `commands/`。
- `extend_script/`：ES3 源码、类型提示、测试和 `.jsx` 输出。
- `uxp/scripts/`：UXP Script 源码、测试与 `.psjs` 输出。
- `uxp/plugins/`：UXP Plugin 的 Adobe Manifest、Package-local Node / TypeScript 配置与 UDT 开发输出；
  `.ccx` 由 UDT 创建，不由根级 CLI 生成。
- `uxp/hybrid/`：UXP 与 Native C++ 的 Hybrid Plugin；只有出现 Native 需求时才计划创建。

当前没有 UXP Hybrid Plugin 实际需求时，可以暂不创建 `uxp/hybrid/`；出现高性能计算、既有 Native Pipeline 集成或其他 Native Library 需求后再增加。

<!-- END: auto-generated -->
