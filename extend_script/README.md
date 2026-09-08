# ExtendScript Development

ExtendScript runtime source belongs under `extend_script/src/<group>/<package>/`. Package identity, runtime entry,
version, and Photoshop compatibility come from `package.metadata.json`; directory names are not loader identity.

Create a source package from the repository root:

```powershell
pnpm cli -- create extend_script document/create `
    --id photoshop.document.create `
    --entry create.jsx `
    --version 1.0.0 `
    --min-host 24.0 `
    --display-name "Create Document"
```

Run the development lifecycle:

```powershell
pnpm check:types:extendscript
pnpm validate:extendscript
pnpm build:extendscript
pnpm package:extendscript
```

`extend_script/typings/extend_script.d.ts` provides the selected ExtendScript runtime globals, file-system objects,
and measurement values. `photoshop.d.ts` provides the common Photoshop 2020 document, layer, selection, color,
save/export, and Action Manager development surface. Both files are ambient, development-only declarations.

The dedicated type check currently validates those declarations and compile-time fixtures. Raw `.jsx` and `.jsxinc`
type-check projections remain a later Builder step because ExtendScript preprocessing directives are not standard
TypeScript input. ScriptUI, BridgeTalk, Socket, ExternalObject, E4X, UXP, Web DOM, and Node.js types are intentionally
absent from this baseline.

`build` resolves repository-local `.jsxinc` dependencies and writes self-contained JSX plus `package.metadata.json`
to `extend_script/build/<group>/<package>/`.
`package` always validates and rebuilds before creating `extend_script/dist/extend_script.zip`. The archive preserves
the `<group>/<package>/` layout and excludes the top-level `example` group. Because it produces one workspace-wide
archive, `package` does not accept `--id` or `--path`; those selectors remain available to `validate` and `build`.
Neither command executes Photoshop, installs scripts, or creates `.ccx` packages. Neither command copies `.d.ts`
files into `build/` or the ZIP archive.

Absolute includes, `JSINCLUDE`, paths outside `extend_script/src/`, E4X, `for each`, modern JavaScript syntax, and
Node/Browser/UXP runtime APIs are outside the current reproducible ES3 policy. A successful offline package still
requires validation in an explicitly identified Photoshop host version.

## Localized QA warning and error templates

All 19 QA packages provide top-level `warning` and `error` objects in `package.metadata.json`. Each maps `en-US`,
`zh-CN`, `zh-TW`, and `ja-JP` directly to a text template. Both fields are optional in Metadata v1 for compatibility
with other packages; when present, each must contain at least one valid language key with non-blank string content.
Build and ZIP packaging preserve these fields. The CLI does not render them or accept a new language option.

- `warning` describes an unavailable check: JSX cannot execute, or the required target does not exist or cannot be
  accessed. Supply `{message}` with the localized execution failure or missing-target reason from the calling tool.
- `error` describes a completed check whose result violates the requirement. Supply `{actual}` with a readable
  summary of the failed check, and `{expected}` where the template includes it.

Choose the field by the outcome, not by the rule's configured `Info`, `Warning`, or `Error` severity. These metadata
keys do not change `RuleResult.status`: an execution failure can have status `error` and use the `warning` template;
a completed failed check has status `fail` and uses the `error` template. Do not render a failed-check message for a
successful or skipped check. A missing document prevents background-layer collection and uses `warning`; a successful
collection reporting `exists: false` means the required background layer is missing and uses `error`.

For example, the Simplified Chinese templates for document dimensions are:

```json
{
  "warning": {
    "zh-CN": "无法检查文档尺寸（JSX 无法执行或目标不存在）：{message}。"
  },
  "error": {
    "zh-CN": "文档尺寸不符合要求：当前 {actual}，要求 {expected}。"
  }
}
```

### Calling-tool formatting contract

Select the exact requested language key within the chosen field; if absent, use `en-US`. If neither exists, the
calling tool supplies its own generic message. Do not choose an arbitrary translation or switch warning/error fields.
Replace named placeholders once as literal text, without evaluating expressions or expanding tokens inside inserted
values. Leave a placeholder unchanged when its parameter is missing. Render the result as plain text.

`message`, `actual`, and `expected` are display strings prepared by the calling tool, not raw collector objects or
additional metadata fields. Localize reasons, labels, units, and list separators for the selected template language.
Do not stringify an entire `actual` object as a substitute for a useful summary. Resolve rule parameter overrides and
defaults before preparing `expected`; the table below refers to those effective parameters.

Every warning uses only `{message}`. Error templates use the following inputs; `actual.*` refers to collector facts,
while a failing-node list is selected by the external checker from those facts.

| Package | `{actual}` source / display | `{expected}` source / display |
| --- | --- | --- |
| `alpha_bit_count` | `actual.bitsPerChannel`; retain channel statistics as context | `bitsPerChannel` (default 8) |
| `background_exist` | `actual.exists` and background name, if available | `expected`: yes/no (default yes) |
| `color_mode_check` | `actual.mode` and `actual.bitsPerChannel`, with readable labels | `mode` and `bitsPerChannel` |
| `color_threshold_value` | Selected-channel histogram violations | `channel`, `minimum`, `maximum` |
| `ext_is_lowercase` | `actual.extension` | — |
| `has_empty_layer` | Names of empty layers selected from `actual.layers` | — |
| `has_hidden_layer` | Names of hidden layers/groups selected from `actual.layers` | — |
| `has_over_size_layer` | Failing layer names/bounds against `actual.width` and `actual.height` | — |
| `has_transparency_pixel` | Transparency findings derived from `actual.histograms` | — |
| `is_gray` | Non-gray pixel findings derived from `actual.histogram` | — |
| `is_tga_rle` | Numeric `actual.typeCode` from the saved TGA header | —; fixed types 9, 10, 32, 33 in the template |
| `layer_nameing_copy_check` | Names selected for duplicates or copy suffixes | — |
| `layer_naming_check` | Invalid layer/group names selected from the `actual` array | — |
| `layer_naming_meaning_check` | Names rejected by the lexicon evaluation | — |
| `naming_with_space` | `actual.stem` (file name without extension), checked for ASCII spaces | — |
| `ps_version` | `actual.version` | Label for `targetMajorVersion`, or its numeric value |
| `resolution_check` | `actual.width` × `actual.height`, in px | `w` × `h`, in px (each defaults to 2048) |
| `total_layers` | `actual.topLevelCount` (layers and groups at the top level) | `op` and `count` (default eq 1) |
| `zero_fill_opacity_layer` | Names of layers/groups with zero opacity or applicable fill opacity | — |

`alpha_bit_count` compares the selected 1/8/16/32 bits per channel. `total_layers` compares the top-level count
with a non-negative integer using eq/neq/gt/gte/lt/lte. Both retain Info severity but return fail when
their condition is unmet.
The four configurable checks return pass/right when the condition matches and fail/error otherwise; JSX only collects
facts. `is_tga_rle` has no parameters: its manifest delegates the fixed check to `photoshop.qa.isTgaRLE`
for a file target. The checker limits applicability to TGA extensions and accepts image types 9, 10, 32, and 33
after a successful header read.
Its object-shaped `actual` is not subject to a scalar manifest assertion; no implicit assertion field mapping is used.
Non-TGA files are skipped; opening or reading a TGA file unsuccessfully is an error.
Legacy `expected` requests are rejected.

Resolution parameters `w` and `h` must be positive integers and match both dimensions exactly. The former `sizePx`
parameter is rejected as unknown; migrate existing requests to `w` and `h`. Omitted parameters use their own defaults.
