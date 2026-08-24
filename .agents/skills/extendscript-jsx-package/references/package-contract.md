# Package contract

## Source layouts

Regular Package:

```text
extend_script/src/<group>/<package>/
├── <entry>.jsx
└── package.metadata.json
```

Rule collector Package:

```text
extend_script/src/<group>/<package>/
├── <entry>.jsx
├── rule.json
└── package.metadata.json
```

`.jsxinc` includes may be added when they contain genuinely shared or separable logic. Do not add UXP `.psjs`, `.ccx`,
build output, or distribution artifacts below `extend_script/src/`.

Keep a single-purpose collector directly in its Package entry JSX. Do not introduce a Package-local
`collector.jsxinc` merely to split an entry from its only implementation. Files under a group-level `_shared/`
directory must be Package-neutral primitives used by at least three Packages; rule-specific collection,
ActionDescriptor construction, temporary-object cleanup, and verdict logic do not belong there.

## Naming and formatting

- Package paths, runtime groups, package names, entries, and includes use `snake_case`.
- Capability IDs follow `photoshop.<group>.<capability>` and the Metadata Schema pattern.
- Keep the sidecar name exactly `package.metadata.json`; keep the optional Rule Manifest exactly `rule.json`.
- Use CRLF, UTF-8 without BOM, four spaces in JSX, two spaces in JSON, and at most 120 characters per line.
- Put `// Capability: <metadata id>` on the first line of the JSX entry.

## Metadata

Follow `schemas/package-metadata.schema.json`; do not reproduce or loosen it. The stable field order is:

```text
schemaVersion, id, category?, version, runtime, host, testedVersions?, displayName, description?, interactive
```

`runtime.type` is `extend_script`. `runtime.entry` is a package-relative `.jsx` path. `host.application` is
`photoshop`. Set `interactive: true` exactly when the JSX uses `alert`, `confirm`, or `prompt`; otherwise use `false`.
Do not add fields rejected by the schema.

`category` classifies the Package. It is required by the composite validator when the Package contains `rule.json`
and is omitted for regular Packages that have no category contract.

`host.minVersion` describes whether the JSX artifact can execute. It is not a business assertion and must not be
silently copied from a Rule Manifest threshold. Add `testedVersions` only after reproducible Host validation.

## JSX behavior

- Use ECMAScript 3 syntax. Do not use `let`, `const`, arrow functions, classes, template literals, promises, CommonJS,
  browser APIs, Node APIs, or UXP APIs.
- Prefer an IIFE entry and explicit local variables. Keep Photoshop-version claims tied to real API evidence.
- A non-mutating script is behaviorally idempotent when repeated runs leave persistent state unchanged.
- A mutating script must reconcile by a stable identity supplied by the request or existing domain contract: locate,
  compare, create only if missing, and update only if different. Never use a timestamp or random name as identity.
- Do not swallow execution errors into a fabricated success payload. Let execution failures reach the host transport.

## File-level idempotency

Creation is a state transition, not a repeatable overwrite operation:

1. Resolve the exact target directory and inspect it.
2. If absent, scaffold once and write the requested state.
3. If present with another Capability ID, stop.
4. If present with the same semantic state, perform no writes.
5. If present with requested changes, preserve unrelated content and patch only those changes.

Keep JSON field order and JSX serialization stable so a repeated request does not create formatting-only diffs. Never
delete or regenerate a whole Package merely to normalize it.

## Verification

Run targeted Validate, targeted Build, and `git diff --check`. The legacy `scripts/check-package.mjs` is not part of the
current validation contract. Build and Execute remain separate.
Package selectors execute only current build artifacts; direct `--file` execution bypasses Package and Host-range
checks.

The builder writes the entry JSX and `package.metadata.json`, and also writes a validated `rule.json` when the source
Package is a Rule Package. Packaging preserves the same three-file boundary and hashes the Rule Manifest as a formal
artifact. Arbitrary sidecars are not copied.
