# Rule Manifest contract

Use this contract only for Packages whose JSX collects facts for an external rule host.

## Responsibility boundary

The JSX collector executes in Photoshop and returns facts:

```json
{
  "actual": "26.11.0",
  "evidence": []
}
```

It does not return `ruleId`, `status`, pass/fail, skip reasons, or errors disguised as results. The external host loads
`rule.json`, resolves the registered Checker, evaluates the returned `actual` and `evidence`, and creates the final
`pass | fail | skip | error` result.

For complex Photoshop semantics, keep collection in JSX and put the decision algorithm in a checker-specific evaluator
registered in the host. Do not move the verdict back into JSX and do not add executable code to the Manifest.

## Manifest shape

```text
RuleManifest
├── schemaVersion
├── id
├── severity
├── checker
├── compatibility?
├── appliesWhen?
├── target?
│   └── where?
├── parameters?
└── assertion?
```

`id` must be identical to the owning Package's `package.metadata.json.id`; it is the single Capability and Rule
identity. Human-readable names belong in Package Metadata localization and are not duplicated in `rule.json`.
Package classification belongs in `package.metadata.json.category` and is not duplicated in `rule.json`.

The four decision layers are distinct:

1. `compatibility`: whether the current runtime can execute the rule; false produces `skip/incompatible`.
2. `appliesWhen`: whether the current document or supplied context needs the rule; false produces
   `skip/notApplicable`.
3. `target`: which Photoshop objects the registered Checker must inspect; no matches produce `skip/noTarget` unless
   that Checker defines another documented result.
4. `assertion`: what qualifies the Checker's typed `actual` value as passing.

All four are optional when the registered Checker supplies an unambiguous default. Omit an inapplicable layer instead of
inventing a predicate that is always true.

## Conditions

`appliesWhen` and `target.where` use a small JSON AST:

```json
{
  "all": [
    {
      "field": "document.mode",
      "op": "eq",
      "value": "RGB"
    },
    {
      "field": "document.bitDepth",
      "op": "in",
      "value": [
        8,
        16
      ]
    }
  ]
}
```

A condition is exactly one of a predicate, `all`, `any`, or `not`. Fields and their types are declared by the Checker
Registry; they are not arbitrary JSONPath or dynamic Photoshop DOM reflection.

Supported predicate operators are `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `notIn`, `exists`, `notExists`, and
`matches`. Supported assertion operators add `empty`, `notEmpty`, `countEq`, `countLte`, and `countGte`. Operators must
match the registered field or actual type. Do not coerce strings to numbers; compare version values as versions.

Never add `expression`, `script`, `eval`, `map`, `filter`, `reduce`, or `foreach`. If the operator set cannot express a
Photoshop rule clearly, use a checker-specific host evaluator.

## Compatibility versus Package Metadata

`package.metadata.json.host` says whether the JSX artifact can execute. Manifest `compatibility` says whether this rule
needs an additional platform or capability. Avoid duplicating version bounds. If both layers declare bounds, the host
must use their intersection and reject an impossible range while loading the Package.

## Example

```json
{
  "schemaVersion": 1,
  "id": "photoshop.example.host_result_rule",
  "severity": "Error",
  "checker": "host.version",
  "compatibility": {
    "platforms": [
      "windows"
    ]
  },
  "target": {
    "type": "application"
  },
  "assertion": {
    "op": "gte",
    "value": "26.0"
  }
}
```

Here the Checker Registry defines `host.version` as producing a scalar `version`, so `gte` has deterministic semantics.
