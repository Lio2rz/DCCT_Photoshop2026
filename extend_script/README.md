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
