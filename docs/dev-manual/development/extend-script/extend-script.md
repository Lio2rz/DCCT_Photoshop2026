# ExtendScript
<!-- BEGIN: auto-generated -->

本章说明仓库中 ExtendScript Package 的最小结构、构建产物、外部 Photoshop 宿主执行协议，以及可选
Rule Manifest 的加载与求值边界。这里描述的是当前 TypeScript CLI 和 Photoshop COM 通道的实际行为，
不是 UXP Script 或 UXP Plugin 的执行方式。

## 基础单元

`extend_script` 的发现与交付基础单元是一个 Package 目录：

```text
extend_script/src/<group>/<package>/
├── <entry>.jsx
├── package.metadata.json
└── rule.json                 # 仅 Rule Collector Package 提供
```

普通 Package 只需要 JSX 入口和 Metadata；需要由外部 Rule Host 判定的 Package 才提供 `rule.json`。
源码可以通过 `#include` 使用 `.jsxinc`，但构建器会把依赖展开为自包含 JSX。组级 `_shared` 目录只存放
跨多个 Package 复用的原语，不包含 `package.metadata.json`，因此不会被发现为 Package。

### 三个核心文件

| 文件 | 运行位置 | 定位 |
| --- | --- | --- |
| `<entry>.jsx` | Photoshop ExtendScript Runtime | 执行 DOM 或 Action Manager 操作；Rule Collector 只返回事实 |
| `package.metadata.json` | CLI、Catalog 或外部宿主 | 声明 Package 身份、分类、入口、Host 范围、显示文本和交互性 |
| `rule.json` | Rule Host | 声明 Checker、严重度、适用条件、目标、参数和可选断言 |

JSX 不负责发现自身，Metadata 不包含 Photoshop 业务逻辑，Rule Manifest 也不包含可执行脚本。三者通过同一个
Package ID 关联；`rule.json.id` 必须与 `package.metadata.json.id` 完全一致。

## JSX Runtime 负载

入口 JSX 使用 ECMAScript 3 语法并在 Photoshop 同步执行。源码首行使用
`// Capability: <package id>` 标识能力。普通脚本可以执行交互或修改文档；Rule Collector 的返回值必须是可解析
JSON 字符串，且只包含：

```json
{
    "actual": {},
    "evidence": []
}
```

`actual` 是 Checker 所需的规范化事实，`evidence` 是证据数组。Collector 不返回 `status`、`severity`、
`res_des` 或编辑建议，也不把执行异常包装成成功结果。外部宿主负责把 Photoshop 或序列化异常转换为
`error`。

源码 JSX 可以包含 `#target photoshop`，但它不是本项目 COM 执行通道选择 Photoshop 的必要条件：COM 已经通过
`Photoshop.Application` 明确连接目标应用。Example 中省略该指令仍可由 `DoJavaScriptFile` 正常执行。

## Package Metadata

Metadata 必须符合 [Package Metadata Schema](../../../../schemas/package-metadata.schema.json)。主要属性如下：

| 属性 | 含义 |
| --- | --- |
| `schemaVersion` | 当前固定为 `1` |
| `id` | 稳定 Capability 与 Package 身份，格式为 `photoshop.<group>.<capability>` |
| `category` | Package 分类；Rule Package 必须提供，普通 Package 可省略 |
| `version` | Package 自身的语义版本 |
| `runtime.type` | 固定为 `extend_script` |
| `runtime.entry` | Package 内相对路径形式的 `.jsx` 入口 |
| `host.application` | 固定为 `photoshop` |
| `host.minVersion/maxVersion` | JSX 是否可在该 Photoshop Host 执行 |
| `testedVersions` | 仅记录已有可复现实机证据的版本 |
| `displayName/description` | 本地化显示信息 |
| `interactive` | JSX 是否调用 `alert`、`confirm` 或 `prompt` |

`host` 范围是 Runtime 可执行性声明，不等同于 Rule 的业务阈值或严格兼容性证明。

## Rule Manifest

Rule Manifest 必须符合 [Rule Manifest Schema](../../../../schemas/rule-manifest.schema.json)，并由外部宿主加载。
它没有 `name` 字段；人类可读名称来自 Package Metadata。

| 属性 | 是否必需 | 宿主语义 |
| --- | --- | --- |
| `schemaVersion` | 是 | 当前固定为 `1` |
| `id` | 是 | 必须等于所属 Package ID，并在工作区唯一 |
| `severity` | 是 | `Info`、`Warning` 或 `Error` |
| `checker` | 是 | Checker Registry 中的稳定键，不是待执行表达式 |
| `compatibility` | 否 | 额外的平台、Host 范围和能力要求；环境不满足时形成对应的 skip |
| `appliesWhen` | 否 | 对 Collector `actual` 求值；不满足时为 `skip/notApplicable` |
| `target` | 否 | 声明 application、document、file、layers 或 channels 目标；`where` 无匹配时为 `skip/noTarget` |
| `parameters` | 否 | `select/number/integer` 定义、默认值与必填约束 |
| `assertion` | 否 | 通用 Checker 可使用的断言；复杂规则由专用 Checker 判定 |

条件是由 predicate、`all`、`any`、`not` 组成的递归 JSON 树。Predicate 支持 `eq`、`neq`、`gt`、
`gte`、`lt`、`lte`、`in`、`notIn`、`exists`、`notExists` 和 `matches`；Assertion 额外支持
`empty`、`notEmpty`、`countEq`、`countLte` 和 `countGte`。Manifest 不能包含 `eval`、脚本或函数。

`compatibility.requiredCapabilities` 使用结构化能力对象。当前支持 `type: lexicon`，可用 `languageTag` 选择
`en-US`、`zh-CN`、`zh-TW` 或 `ja-JP`；省略时默认 `en-US`。目标语言不可用时宿主尝试 `en-US`，两者均
不可用则在执行 JSX 前返回 `skip/capabilityUnavailable`。非法或非规范语言标签属于 Rule Schema 错误，不会
被回退掩盖。

外部 Node Host 通过 `runCheckCommand` 的第四个参数注入 `RuleHostServices`。`lexicon` 服务声明可用语言，并
接收完整名称而不是宿主预分词后的词项：

```ts
await runCheckCommand(args, context, executor, {
    lexicon: {
        supportedLanguageTags: ["en-US", "zh-CN"],
        async checkNames({ languageTag, names }) {
            return { languageTag, version: "backend-version", results: await backend.checkNames(names) };
        },
    },
});
```

Provider 必须为每个去重后的请求名称返回且只返回一个 `{name, meaningful, unknownTerms?}`。网络、鉴权、
重试、缓存和分词由 Provider 实现；仓库不包含 HTTP Client 或词典数据。

### 通用 Rule JSON 解析

外部宿主不需要使用本仓库的 TypeScript 类型，但必须把 `rule.json` 当作普通 JSON 数据处理。以下伪代码覆盖
所有对象属性和数组元素，不依赖固定字段枚举，也不执行 JSON 中的任何文本：

```text
function loadRule(rulePath, metadata, schema, checkerRegistry):
    bytes = readAllBytes(rulePath)
    text = decodeUtf8WithoutExecuting(bytes)
    value = parseJson(text)

    require schema.validate(value)
    require value is Object
    require value.id == metadata.id
    require checkerRegistry.contains(value.checker)

    visitJson(value, path = [])
    return value

function visitJson(value, path):
    if value is Object:
        for each key in value.keys():
            visitJson(value[key], path + [key])
        return

    if value is Array:
        for index from 0 to value.length - 1:
            visitJson(value[index], path + [index])
        return

    consumeScalar(path, value)  # null, boolean, number or string
```

Schema 校验负责拒绝未知字段和错误类型；递归访问负责让通用宿主观察全部嵌套属性。解析器不得使用 `eval`，
也不得把 `checker` 当作代码。Checker Key 只能查找预先注册的宿主函数。

参数解析按 Manifest 中的定义执行：先使用请求覆盖值，再使用 `default`；缺少 `required` 参数、类型不符或出现
未知参数均形成确定的参数错误。`select.options` 使用管道分隔，参数值是从零开始的选项索引。

## 外部宿主执行 JSX

外部宿主应执行 `extend_script/build/<group>/<package>/` 下的构建产物，而不是直接执行仍含 `#include` 的源码。
当前 Windows 通道的等价流程如下：

```text
load package.metadata.json
validate metadata and resolve runtime.entry inside package directory
resolve required Rule capabilities
if no requested or en-US fallback capability is available:
    return skip/capabilityUnavailable without connecting to Photoshop
connect or start Photoshop.Application
read Photoshop.Application.Version and validate metadata host range

if this is a normal file execution:
    resultText = Photoshop.DoJavaScriptFile(entryPath)
else:
    parameters = resolve rule parameters
    scriptText = readUtf8(entryPath)
    scriptText = removeLineDirectives(scriptText, "#target")
    bootstrap = "var __dcctoolArguments = " + serializeJson(parameters) + ";\r\n"
    resultText = Photoshop.DoJavaScript(bootstrap + scriptText)

release COM object
```

参数必须由 JSON 序列化器生成，不能手工拼接未转义文本。当前 `check` 命令即使参数对象为空，也会通过
`DoJavaScript` 注入 `{}`；`execute` 的 Package 或 `--file` 路径不传参数，因此使用 `DoJavaScriptFile`。
注入语句必须位于可执行 JavaScript 的开头，而 ExtendScript `#target` 指令不能安全地位于该语句之后，所以文本
执行路径会先移除 `#target`。构建产物中的 include 展开标记只是注释，不影响执行。

## Rule Check 数据流

```mermaid
flowchart LR
    Request["Request parameters"] --> Resolve["Resolve defaults and validate"]
    Resolve --> Capability["Resolve required capabilities"]
    Capability --> JSX["Execute built Collector JSX"]
    Capability --> Skip["skip / capabilityUnavailable"]
    JSX --> Payload["Parse actual / evidence"]
    Manifest["Load and validate rule.json"] --> Checker["Resolve registered Checker"]
    Payload --> Checker
    Checker --> Result["pass / fail / skip / error"]
    Result --> Batch["Batch summary and exit code"]
```

最终结果包含 `ruleId`、`checker`、`status`、`severity`、`actual`、`evidence`、`icon` 和 `res_des`，
并可包含 `skipReason`、`edit_des`、`node` 或 `error`。`skipReason` 包括 `incompatible`、
`notApplicable`、`noTarget` 和 `capabilityUnavailable`。批量结果额外统计四种状态。任一 `fail/error` 时
`check` 返回退出码 1；仅有 `pass/skip` 时返回 0；CLI 用法或请求 Schema 错误返回 2。

## 生命周期

| 阶段 | 命令 | 行为 |
| --- | --- | --- |
| Validate | `pnpm cli -- validate extend_script` | 发现 Package，校验 Metadata、Rule、入口、include 和 ES3 策略 |
| Build | `pnpm cli -- build extend_script [--id/--path]` | 生成自包含 JSX，并复制规范化 Metadata 与可选 Rule |
| Execute | `pnpm cli -- execute extend_script --path <group/package>` | 只执行当前构建产物，不隐式构建 |
| Check | `pnpm cli -- check extend_script [--id/--path] [--request] [--json]` | 执行 Collector 并在 Node 宿主判定 Rule |
| Package | `pnpm cli -- package extend_script` | 重新验证和构建，将非 `example` Package 聚合进 ZIP |

`check` 会逐字比较构建 JSX、Metadata 和 Rule 与当前源码解析结果；缺失时返回 `BUILD_NOT_FOUND`，过期时返回
`BUILD_OUTDATED`。不带选择器时只运行非 `example` Rule Package，并按 Package 路径稳定排序；单项失败不会中断
后续 Rule。

## Package 索引

- [Example Packages](example/example.md)：最小交互式脚本和 Host Result Rule 示例。
- [QA Rule Packages](qa/qa.md)：C01–C19 Photoshop QA Collector 与 Checker 契约。

相关实现以 [Executor](../../../../src/extendscript/executor.ts)、
[Rule Host](../../../../src/rules/checkers.ts) 和
[Rule 类型](../../../../src/rules/types.ts)为准。

<!-- END: auto-generated -->
