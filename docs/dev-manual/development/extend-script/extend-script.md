# ExtendScript
<!-- BEGIN: auto-generated -->

本章是仓库内 Photoshop ExtendScript Package 的创建、构建、宿主接入和验收规范。实现与本文冲突时，
以下内容按优先级作为事实来源：当前 JSON Schema、TypeScript CLI、Package 源码和测试；本文负责解释这些
契约，但不扩展它们。

这里的 Package 不是 UXP Script、UXP Plugin 或 `.ccx`。开发源码位于 `extend_script/src/`，构建产物是
自包含 `.jsx`，发行产物是包含多个 Package 的 `extend_script.zip`。

## 两类 Package 与两层宿主

| 对象 | 运行位置 | 职责 |
| --- | --- | --- |
| 普通 Package | Photoshop ExtendScript Runtime | 执行一个脚本能力，可读取或修改 Photoshop 状态 |
| Rule Collector Package | Photoshop ExtendScript Runtime | 只采集 `{actual,evidence}`，不生成 pass/fail |
| Photoshop Execution Host | Photoshop 外部进程 | 连接 Photoshop、校验 Host 版本、注入参数并执行 JSX |
| Rule Host | Photoshop 外部进程 | 加载 Manifest、解析参数、校验 Collector 数据并运行 Checker |

仓库 CLI 同时提供 Photoshop Execution Host 和 Rule Host 的参考实现。独立宿主可以使用其他语言实现，
但必须满足本文的数据和错误语义。仓库没有发布可供第三方安装的 Rule Host SDK。

## 最低需求

### 仓库开发环境

- Node.js `>=24 <25`。
- pnpm `11.22.0`，以根 `package.json` 的 `packageManager` 为准。
- 源文件使用 UTF-8、CRLF；JSX/JSXINC 四空格缩进，JSON 两空格缩进，单行不超过 120 字符。
- Package 路径、入口和 Include 使用 `snake_case`；文档路径使用 lowercase kebab-case。

Create、Validate、Build 和 Package 是离线操作，不要求 Photoshop 或 Windows COM。Execute 和 Check 的
内置执行通道具有额外的 Windows 前提。

### 内置 Photoshop Execution Host

要使用仓库 CLI 执行 JSX，最低需要：

1. Windows 能启动 `powershell.exe`。
2. Photoshop 已安装并注册无版本 ProgID `Photoshop.Application`，当前桌面用户有权限连接或启动它。
3. COM 对象提供 `Version`、`DoJavaScriptFile` 和 `DoJavaScript`。
4. 被选 Package 已通过校验和构建，且构建内容仍与当前源码、Metadata 及可选 Rule 一致。
5. 当前 Photoshop 的精确 `Application.Version` 位于 Package Metadata 的 Host 范围内。

创建 COM 对象可能启动当前注册的 Photoshop。CLI 不能在多个并存版本中按版本号选择应用，最终版本必须以
返回的精确 `Application.Version` 为准。Photoshop 没有仓库级统一最低版本；每个 Package 由
`host.minVersion` 和可选 `host.maxVersion` 单独声明可执行范围。

Windows、PowerShell、10 MiB 子进程输出上限、同步串行执行以及没有 timeout、retry、cancel，都是当前 CLI
传输实现的限制，不是 Photoshop ExtendScript 的通用平台要求。

### 外部 Rule Host

最小 Rule Host 必须具备：

- Metadata、Rule Manifest、Check Request 和 Rule Result 的 Schema v1 加载与校验。
- Package 根内安全的 `runtime.entry` 解析，禁止绝对路径和目录逃逸。
- Package ID 与 Rule ID 一致性检查，以及预注册 Checker Key 检查。
- 参数默认值、必填、类型、select 选项、数值范围、未知参数和跨参数关系校验。
- 必需能力预检；C09 需要 LexiconService，其他 Rule 不因此被强制依赖词典。
- `__dcctoolArguments` JSON 注入以及 Collector 字符串结果解析。
- 通用 `{actual,evidence}` 外形检查、Checker 专属 `validateActual` 和 `evaluate`。
- `pass | fail | skip | error` 结果及批量 summary 生成。

发行 ZIP 只包含构建 JSX、Metadata 和可选 `rule.json`，不包含 Checker Registry、actual guard 或 evaluator。
独立 Rule Host 必须携带与 Package 同批交付的 Checker 实现。

## Package 布局

普通 Package：

```text
extend_script/src/<group>/<package>/
├── <entry>.jsx
└── package.metadata.json
```

Rule Collector Package：

```text
extend_script/src/<group>/<package>/
├── <entry>.jsx
├── package.metadata.json
└── rule.json
```

源码可以 `#include` `.jsxinc`。构建器会递归展开 Include，使最终入口不依赖源码目录。Include 必须位于
`extend_script/src` 内，不能使用绝对路径、逃逸源码根或形成循环。

组级 `_shared/` 不是 Package，不含 Metadata。它只存放被至少三个 Package 复用的中性原语；规则判定、
单一 Collector 实现、ActionDescriptor 和专用清理逻辑不应移入共享层。

## 从零创建普通 Package

Create 命令只生成普通 Package 的 JSX 和 Metadata：

```powershell
pnpm cli -- create extend_script tools/sample_package `
  --id photoshop.tools.sample_package `
  --entry sample_package.jsx `
  --version 1.0.0 `
  --min-host 23.0 `
  --display-name "Sample Package" `
  --description "Demonstrates an ExtendScript package."
```

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| `<group>/<package>` | 是 | 两段 `snake_case` 路径；`_shared` 保留 |
| `--id` | 是 | 稳定 Capability ID，通常为 `photoshop.<group>.<capability>` |
| `--entry` | 是 | Package 内 `.jsx` 相对路径 |
| `--version` | 是 | Package 版本 |
| `--min-host` | 是 | JSX 可执行的最低 Photoshop 版本 |
| `--max-host` | 否 | JSX 可执行的最高 Photoshop 版本 |
| `--display-name` | 是 | `en-US` 显示名 |
| `--description` | 否 | `en-US` 描述 |
| `--interactive` | 否 | 使用 `alert`、`confirm` 或 `prompt` 时设置 |

Create 不覆盖已有目录，也不生成 `category`、`rule.json`、Checker、测试或文档。当前模板还会把
`#target photoshop` 写在 Capability 注释之前；创建后必须按项目约定将
`// Capability: <metadata id>` 调整为入口第一行。当前 Validator 不强制这一行序，但正式 Package 必须遵守。

## Package Metadata

Metadata 必须符合
[Package Metadata Schema](../../../../schemas/package-metadata.schema.json)。普通 Package 的最小示例：

```json
{
  "schemaVersion": 1,
  "id": "photoshop.tools.sample_package",
  "version": "1.0.0",
  "runtime": {
    "type": "extend_script",
    "entry": "sample_package.jsx"
  },
  "host": {
    "application": "photoshop",
    "minVersion": "23.0"
  },
  "displayName": {
    "en-US": "Sample Package"
  },
  "interactive": false
}
```

稳定字段顺序为：`schemaVersion`、`id`、`category?`、`version`、`runtime`、`host`、
`testedVersions?`、`displayName`、`description?`、`interactive`。

- Rule Package 必须在 Metadata 增加 `category`；普通 Package 没有分类契约时省略。
- `host` 描述 JSX 是否可执行，不是 Rule 的业务阈值。
- `interactive: true` 只表示脚本可能等待用户交互。
- `testedVersions` 只记录实际、可复现的精确 `app.version`；它不参与版本 gating。

## JSX Runtime 契约

入口使用 ECMAScript 3，并以以下顺序开始：

```javascript
// Capability: photoshop.tools.sample_package
#target photoshop
(function () {
    // implementation
}());
```

禁止依赖 Promise、CommonJS、Node、浏览器或 UXP API。非交互 Package 不得调用 `alert`、`confirm` 或
`prompt`。Rule Collector 必须同步返回可解析的 JSON 字符串，只包含事实：

```json
{
  "actual": {
    "count": 2
  },
  "evidence": [
    {
      "kind": "fact",
      "source": "Document.layers.length",
      "value": 2
    }
  ]
}
```

Evidence 项的最小字段是 `kind` 和非空 `source`：

| 字段 | 契约 |
| --- | --- |
| `kind` | 当前仅允许 `fact` 或 `lexicon` |
| `source` | 非空字符串，标识事实来源 |
| `value` | 可选事实值 |
| `unit` | 可选字符串单位 |
| `details` | 可选对象，补充稳定的结构化上下文 |

Collector 不返回 `ruleId`、`status`、`severity`、pass/fail 或错误伪装的成功负载。序列化和 Photoshop
异常应传播到 Host。所有临时文档、图层、通道、选择区、首选项和活动文档恢复都由 Collector 自己在
`finally` 中完成；COM 传输层只释放 COM 引用，不提供 Photoshop 状态事务，也不会退出 Photoshop。

只读 Collector 重复执行不得改变持久状态。修改型普通脚本必须使用稳定身份进行查找、比较和收敛，禁止依靠
时间戳或随机名称避免重复。

## 把普通骨架升级为 Rule Package

Create 后按以下顺序补齐：

1. 在 Metadata 增加稳定的 `category`。
2. 创建与 Metadata ID 完全一致的 `rule.json`。
3. 让 JSX 只返回 `{actual,evidence}`，不要把 Manifest 断言复制进 Collector。
4. 在 `src/rules/checkers.ts` 注册 Checker，同时提供 `validateActual` 与 `evaluate`。
5. 为 Collector、Checker、参数预检、Host 结果和特殊字符序列化增加测试。
6. 新增或更新 Package 文档，并加入 `docs/dev-manual/SUMMARY.md`。

当前不创建 `actual.schema.json` 或 `actualVersion`。Checker 的 TypeScript 类型、运行时 `validateActual`
和测试共同定义实际契约；守卫失败统一产生 `error/COLLECTOR_CONTRACT_INVALID`。

## Rule Manifest v1

Manifest 必须符合
[Rule Manifest Schema](../../../../schemas/rule-manifest.schema.json)。示例：

```json
{
  "schemaVersion": 1,
  "id": "photoshop.tools.sample_rule",
  "severity": "Error",
  "checker": "photoshop.tools.sampleRule",
  "compatibility": {
    "platforms": [
      "windows"
    ]
  },
  "target": {
    "type": "document"
  },
  "parameters": {
    "channel": {
      "type": "select",
      "required": true,
      "options": [
        {
          "label": "RGB",
          "value": 0
        },
        {
          "label": "Red",
          "value": 1
        }
      ]
    },
    "minimum": {
      "type": "integer",
      "default": 0,
      "minimum": 0,
      "maximum": 255
    },
    "maximum": {
      "type": "integer",
      "default": 255,
      "minimum": 0,
      "maximum": 255
    }
  },
  "parameterRelations": [
    {
      "left": "minimum",
      "op": "lte",
      "right": "maximum"
    }
  ]
}
```

Select 的 `options` 是 `{label,value}` 数组，运行时传递 `value`，不是选项索引。Option 值必须唯一，默认值
必须命中一个 Option。number/integer 可以设置 `minimum/maximum`；当前跨参数关系支持数值参数的 `lte`。
未知参数以及必填、类型、范围和关系错误都在调用 Photoshop Executor 前返回。

`compatibility.requiredCapabilities` 使用结构化服务需求。当前 Lexicon 语言标签为 `en-US`、`zh-CN`、
`zh-TW`、`ja-JP`；省略语言时默认 `en-US`。C09 必须且只能声明一个 Lexicon 能力。Provider 缺失时返回
`skip/capabilityUnavailable` 且不执行 JSX；Provider 调用失败或返回不完整数据则返回
`error/LEXICON_LOOKUP_FAILED`。

## Rule Host 求值顺序

仓库参考 Host 使用以下顺序：

```text
加载并校验 Metadata、Rule 和 Check Request
  -> 验证当前构建产物
  -> 解析默认值、参数类型、范围和关系
  -> 检查 requiredCapabilities
  -> 调用 Photoshop Execution Host
  -> 解析 Collector JSON 和 evidence 外形
  -> 检查 Rule compatibility 结果
  -> 执行 Checker validateActual
  -> 执行 appliesWhen / target / evaluate
  -> 生成 RuleResult 和批量 summary
```

参数错误和能力缺失路径不会调用 Photoshop。当前参考实现的 Rule `platforms/minHostVersion/maxHostVersion`
兼容结果是在 Collector 成功后生成；不要把它描述成统一的 JSX 前置门禁。Metadata Host 范围仍由内置
Execution Host 在执行前检查。

`appliesWhen` 为 false 时返回 `skip/notApplicable`；没有目标时返回 `skip/noTarget`；Host 或 Rule 不兼容时
返回 `skip/incompatible`。Checker 只能通过预注册 Key 查找，不能执行 Manifest 中的字符串。

## Photoshop 执行协议

宿主必须从 Package 根读取 Metadata，并把 `runtime.entry` 安全解析为根内自包含 JSX：

- 仓库开发时，Package 根是 `extend_script/build/<group>/<package>/`。
- 发行 ZIP 解压后，Package 根是 `<group>/<package>/`，不能硬编码 `extend_script/build`。

内置传输过程如下：

1. PowerShell 创建 `Photoshop.Application` COM 对象并读取 `Version`。
2. 无参数时调用 `DoJavaScriptFile(entryPath)`。
3. 有参数时读取构建 JSX、移除 `#target` 行，前置
   `var __dcctoolArguments = <JSON>;`，再调用 `DoJavaScript(source)`。
4. 将同步返回值转换为字符串，连同精确 Host 版本编码为传输响应。
5. 在 `finally` 中释放 COM 对象，但不调用 Photoshop `Quit`。

执行器可能返回 `EXECUTE_PLATFORM`、`EXECUTE_TRANSPORT`、`EXECUTE_PROTOCOL`、
`PHOTOSHOP_UNAVAILABLE`、`HOST_VERSION_MISMATCH` 或 `EXECUTE_HOST`。`execute` 保留这些诊断；`check`
将执行失败统一转换为 Rule 的 `error/COLLECTOR_EXECUTION`。

Check Request 的最小形状为：

```json
{
  "schemaVersion": 1,
  "parameters": {
    "photoshop.tools.sample_rule": {
      "channel": 0,
      "minimum": 16,
      "maximum": 239
    }
  }
}
```

## CLI 生命周期

| 阶段 | 命令 | 行为 |
| --- | --- | --- |
| Create | `pnpm cli -- create extend_script <group/package> [options]` | 只创建普通 JSX 与 Metadata 骨架 |
| Validate | `pnpm cli -- validate extend_script [--id/--path]` | 校验 Metadata、Rule、入口、Include 和 ES3 策略 |
| Build | `pnpm cli -- build extend_script [--id/--path]` | 生成自包含 JSX并复制规范化 Metadata/Rule |
| Execute | `pnpm cli -- execute extend_script --path <group/package>` | 执行当前且未过期的构建 Package |
| Check | `pnpm cli -- check extend_script [--id/--path] [--request] [--json]` | 采集并求值 Rule |
| Package | `pnpm cli -- package extend_script` | 全量验证、重建并生成发行 ZIP |

全量 Build 原子替换整个 `extend_script/build`；定向 Build 只替换选中 Package。Package 不接受 selector，
会重新全量验证和构建；ZIP 固定排除顶层 `example` 组，只复制 entry、Metadata 和可选 Rule。

`execute --id/--path` 会校验源码，并要求构建 JSX、Metadata 与当前状态一致。Rule Check 还要求构建
`rule.json` 一致。`execute --file` 只检查目标是现存 `.jsx`，会绕过 Package Schema、Metadata Host 范围、
Include 展开和构建新鲜度检查，只能用于诊断，不能作为正式 Package 验收路径。

批量 Check 中只要存在 `fail` 或 `error`，进程退出码为 1；只有 `pass/skip` 时为 0。CLI 用法错误为 2；
请求 Schema、Package 校验、构建缺失或过期等预检错误为 1。

## 新 Package 验收清单

1. 路径、ID、入口、Metadata 字段和 Capability 首行符合约定。
2. Rule Package 具备 `category`、`rule.json`、Checker、actual guard 和测试。
3. Collector 的实际 `{actual,evidence}` 与文档和 Checker guard 一致。
4. 所有临时 Photoshop 状态均在成功和异常路径恢复；重复执行结果和排序稳定。
5. 定向运行 Validate 与 Build；普通 Package 使用 selector Execute，Rule Package 使用 selector Check。
6. 运行 `check:workspace`、两组类型检查、测试、全量 Validate、Build 和 Package。
7. 连续构建和打包哈希一致，并通过 `git diff --check`。
8. 需要 Photoshop 兼容性结论时，在目标版本记录精确 `app.version` 和可复现步骤后再更新
   `testedVersions`。

不要运行过时的 `check-package.mjs`。类型检查、离线模拟、Validate 或 Build 成功都不能表述为 Photoshop
宿主实测通过。

## 兼容证据分级

- **文档支持**：Adobe Reference 或本地带来源知识库说明 API 存在。
- **离线验证**：Schema、类型、测试、静态校验或构建成功。
- **宿主实测**：在记录的精确 `app.version` 和平台上实际执行成功。
- **未验证**：Metadata 声明范围内但没有当前 Host 证据的版本。

`host.minVersion` 是可执行性声明，不自动成为“宿主实测”。当前 QA 仅 C15 Metadata 记录 Photoshop
`26.11.0`；其他版本必须保留为声明支持或未验证。

## 可工作的示例

- [hello_world](example/hello-world.md)：最小普通 Package；可以 Execute，不能 Check。
- [host_result_rule](example/host-result-rule.md)：最小 Rule Collector 与 Checker 示例。
- [QA Rule Packages](qa/qa.md)：复杂 Collector、结构化 evidence、状态恢复和能力服务示例。

<!-- END: auto-generated -->
