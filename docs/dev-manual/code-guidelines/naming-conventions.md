# 命名规范
<!-- BEGIN: auto-generated -->

本页定义目标源码与 Automation Package 的命名规则。mdBook 文档路径另按 `SUMMARY.md` 使用小写 kebab-case，不适用这里的 Runtime Package 规则。

## Group、Package 与 Entry

Group、Package 和 Runtime Entry 推荐使用：

```text
snake_case
```

示例：

```text
document/
create_document/
export_texture/
convert_color_space/
```

推荐结构：

```text
create_document/
├─ create_document.jsx
└─ package.metadata.json
```

名称一致只帮助人工识别，不构成 Loader 规则。Loader 必须读取 Metadata，不得从目录名自行推导入口文件；字段片段与路径基准以[配置中的 `runtime.entry`](../getting-started/configuration.md#runtimeentry)为权威来源。

## Capability ID

Capability ID 推荐格式：

```text
photoshop.<group>.<capability>
```

示例：

```text
photoshop.document.create
photoshop.document.save
photoshop.layer.create
photoshop.layer.remove
photoshop.export.texture
```

Capability ID 表示功能身份，不携带 Runtime 名称。Capability 与多 Runtime Implementation 的关系以[项目架构](../overviews/project-architecture.md#capability-与-runtime-implementation)为权威来源。

同一 Runtime 下 `(id, runtime.type)` 必须唯一。Physical Path、目录名、Entry 文件名和 Display Name 都不能替代 Metadata ID。

## Group

`<group>` 只承担逻辑分类职责。初始分类示例：

```text
document/
layer/
selection/
channel/
color/
export/
```

目录结构：

```text
document/
├─ create/
├─ save/
└─ close/
```

对应稳定身份：

```text
photoshop.document.create
photoshop.document.save
photoshop.document.close
```

Package 的稳定身份必须读取：

```text
package.metadata.json.id
```

## Artifact 与 Metadata 名称

- ExtendScript Entry 使用 `.jsx`；内部 include 使用 `.jsxinc`。
- UXP Script Entry 使用 `.psjs`。
- UXP Plugin 与 Hybrid Plugin 的安装 Artifact 使用 `.ccx`。
- 项目 Sidecar 固定命名为 `package.metadata.json`。
- Node.js / pnpm 工具链的 Package Manifest 固定命名为 `package.json`。
- Adobe UXP Runtime Manifest 固定命名为 `manifest.json`。

完整字段、Locale Key 和 fallback 规则见[配置](../getting-started/configuration.md)。

<!-- END: auto-generated -->
