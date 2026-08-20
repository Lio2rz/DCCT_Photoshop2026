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
pnpm validate:extendscript
pnpm build:extendscript
pnpm package:extendscript
```

`build` resolves repository-local `.jsxinc` dependencies and writes self-contained JSX to `extend_script/build/`.
`package` always validates and rebuilds before writing JSX plus `package.metadata.json` to `extend_script/dist/`.
Neither command executes Photoshop, installs scripts, creates ZIP files, or creates `.ccx` packages.

Absolute includes, `JSINCLUDE`, paths outside `extend_script/src/`, E4X, `for each`, modern JavaScript syntax, and
Node/Browser/UXP runtime APIs are outside the current reproducible ES3 policy. A successful offline package still
requires validation in an explicitly identified Photoshop host version.
