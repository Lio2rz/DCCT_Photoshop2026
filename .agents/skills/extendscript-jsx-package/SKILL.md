---
name: extendscript-jsx-package
description: >-
  Create or update deterministic Photoshop ExtendScript JSX packages under extend_script/src, including valid
  package.metadata.json and optional four-layer Rule Manifests. Use for package scaffolding, regeneration, or behavior
  changes in this repository; do not use for UXP .psjs/.ccx packages or standalone JSX outside the package tree.
---

# ExtendScript JSX Package

Converge an ExtendScript Package to one deterministic state. Repeating the same request against that state must produce
no file changes and no additional persistent Photoshop objects.

## Load the relevant contracts

- Always read [Package contract](references/package-contract.md) before creating or changing a Package.
- Also read [Rule Manifest contract](references/rule-manifest.md) when the request mentions a rule, checker, QA,
  assertion, evaluation, `rule.json`, `actual`, or `evidence`, or when the target Package already contains `rule.json`.

Treat `schemas/package-metadata.schema.json`, the repository CLI, and the current source tree as authoritative if they
conflict with examples in this skill.

## Convergent workflow

1. Inspect the requested Package path, nearby packages, current Metadata Schema, and relevant Photoshop API evidence.
   Use CodeGraph before repository-wide searches when `.codegraph/` exists.
2. Decide whether the Package is a regular script or a rule collector. Do not add `rule.json` to a regular script.
3. If the Package does not exist, use `pnpm cli -- create extend_script ...` for the initial JSX and Metadata when its
   options cover the request, then adapt the generated files. If it exists, do not run Create again and do not replace
   the directory; compare the requested semantic state and patch only genuine differences.
4. Keep generated content deterministic: stable IDs, stable field order, no timestamps, random values, machine paths,
   or host-observed values in committed files.
5. Implement ES3-compatible JSX. A read-only collector returns facts; a mutating script reconciles a desired state and
   must not blindly append duplicate layers, documents, files, or other persistent objects on repeated execution.
6. For a rule collector, keep verdict generation in the external host. JSX returns only `actual` and `evidence`; it
   must not return `status`, `ruleId`, pass/fail, or encode the Manifest assertion itself.
7. Validate the final Package:

   ```powershell
   node .agents/skills/extendscript-jsx-package/scripts/check-package.mjs <group>/<package>
   pnpm cli -- validate extend_script --path <group>/<package>
   pnpm cli -- build extend_script --path <group>/<package>
   git diff --check
   ```

Run `pnpm test` when repository code, shared typings, schemas, CLI behavior, or an existing Package contract changed.
Execute Photoshop only when Host behavior needs verification and the user has authorized that external action.

## Stop conditions

- Stop rather than overwrite when the requested path already belongs to a different Capability ID.
- Ask for the missing business decision when idempotency requires a stable Photoshop object identity but none is given.
- Report that the current Build copies only the entry JSX and `package.metadata.json`; it does not stage `rule.json`.
  Do not claim a built rule package is deployable until the lifecycle explicitly includes that sidecar.
