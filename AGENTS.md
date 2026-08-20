# Repository Guidelines

## Project Structure & Module Organization

This repository is in the design stage. The maintained content is currently under `docs/dev-manual/` and
`docs/user-manual/`, with each manual organized by its `SUMMARY.md`. The root `src/` and `tests/` directories
contain no tracked implementation or tests. Planned runtime roots are `extend_script/` and `uxp/`; do not move
either beneath `src/`.

Keep runtime artifacts distinct: ExtendScript uses `.jsx` entry files and `.jsxinc` includes, UXP scripts use
`.psjs`, and UXP or Hybrid plugins are packaged as `.ccx`. Build, package, install, load, and execute are separate
lifecycle steps.

## Build, Test, and Development Commands

No package manifest, build script, linter, or automated test runner is committed yet. Use these repository checks:

- `git status --short` — inspect changed and untracked files.
- `git diff --check` — detect whitespace errors before committing.
- `git log -5 --oneline` — review recent commit style and repository direction.

Node.js 24 LTS, a pnpm workspace, and TypeScript are the documented target toolchain, not currently available
project commands. Update this guide when executable tooling is added; do not invent `npm` or `pnpm` workflows.

## Coding Style & Naming Conventions

Follow `.editorconfig`: UTF-8, CRLF line endings, four-space indentation, and a 120-character line limit. JSON and
YAML use two spaces. Documentation paths use lowercase kebab-case. Runtime groups, packages, and entries use
`snake_case`, for example `create_document/create_document.jsx`. Keep sidecar metadata named
`package.metadata.json`.

## Testing and Contribution Workflow

The planned test model has four layers: Schema, Build, Contract, and Photoshop Host tests. No framework or coverage
threshold exists yet. Any Photoshop compatibility claim must identify the host version and include reproducible
validation evidence; host testing cannot be replaced by type checking or an offline build.

Write short, imperative commit subjects consistent with history, such as `add`, `fix`, or `update`. Pull requests
should stay focused, explain the change, link relevant issues, and list validation performed. Include screenshots
only for visible UI changes.

## Agent-Specific Instructions

Because `.codegraph/` exists, use `codegraph explore "<symbol or question>"` before repository-wide text searches
when locating or understanding source. Do not regenerate the index unless explicitly requested.