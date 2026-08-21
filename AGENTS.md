# Repository Guidelines

## Project Structure & Module Organization

The ExtendScript development CLI is implemented under root `src/`, with tests under `tests/`. Command files are
thin facades; reusable ExtendScript behavior lives under `src/extendscript/`, and generic infrastructure lives under
`src/utils/`. Runtime roots remain `extend_script/` and `uxp/`; neither belongs beneath `src/`.

Keep runtime artifacts distinct: ExtendScript uses `.jsx` entry files and `.jsxinc` includes, UXP scripts use
`.psjs`, and UXP or Hybrid plugins are packaged as `.ccx`. Build, package, install, load, and execute are separate
lifecycle steps.

## Build, Test, and Development Commands

The private pnpm workspace, ExtendScript CLI, Metadata Schema, and automated tests are committed. Use these commands:

- `pnpm install --frozen-lockfile` — restore the pinned workspace dependencies.
- `pnpm check:workspace` — verify that TypeScript can resolve the shared base configuration.
- `pnpm check:types` — type-check the Node CLI and ExtendScript ambient declarations without emitting JavaScript.
- `pnpm check:types:extendscript` — check the isolated ExtendScript typings and compile-time fixtures.
- `pnpm test` — run the Node test suite without worker-process isolation.
- `pnpm validate:extendscript` — validate all discovered ExtendScript packages.
- `pnpm build:extendscript` — generate self-contained JSX plus Metadata under `extend_script/build/`.
- `pnpm package:extendscript` — validate and rebuild the workspace, then create
  `extend_script/dist/extend_script.zip`; this aggregate command does not accept package selectors.

- `git status --short` — inspect changed and untracked files.
- `git diff --check` — detect whitespace errors before committing.
- `git log -5 --oneline` — review recent commit style and repository direction.

Node.js 24 LTS, pnpm 11.22.0, and TypeScript 7.0.2 are pinned. The ExtendScript distribution is one ZIP containing
all staged `<group>/<package>/` directories except the top-level `example` group; it is not a `.ccx`. Do not add UXP
package or install commands.

Do not add Vite at the workspace root without a concrete UXP package requirement. UXP package-specific bundlers may
prepare development output for UDT, but `.ccx` packaging belongs to UDT and installation belongs to Creative Cloud
Desktop; the root CLI must not automate either step.

## Coding Style & Naming Conventions

Follow `.editorconfig`: UTF-8, CRLF line endings, four-space indentation, and a 120-character line limit. JSON and
YAML use two spaces. Documentation paths use lowercase kebab-case. Runtime groups, packages, and entries use
`snake_case`, for example `create_document/create_document.jsx`. Keep sidecar metadata named
`package.metadata.json`.

## Testing and Contribution Workflow

The Node suite currently covers ExtendScript Schema, command, validation, build, packaging, and typings artifact
boundaries. Compile-time fixtures cover the development-only ExtendScript and Photoshop ambient declarations. Contract
and Photoshop Host tests remain unimplemented. Any Photoshop compatibility claim must identify the host version and
include reproducible validation evidence; host testing cannot be replaced by type checking or an offline build.

Write short, imperative commit subjects consistent with history, such as `add`, `fix`, or `update`. Pull requests
should stay focused, explain the change, link relevant issues, and list validation performed. Include screenshots
only for visible UI changes.

## Agent-Specific Instructions

Because `.codegraph/` exists, use `codegraph explore "<symbol or question>"` before repository-wide text searches
when locating or understanding source. Do not regenerate the index unless explicitly requested.
