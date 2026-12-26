# Contributing to RenewX

Use the Node 24 version in `.node-version` and the npm version in the root
`packageManager` field. The workspace compiler is TypeScript 6; upgrading it to
TypeScript 7 is a separate decision. Install the locked dependencies with:

```sh
npm ci
```

## Local checks

```sh
npm test                          # All Vitest projects
npm test --workspace @renewx/vue3  # One package, using the same root configuration
npm run typecheck                 # Source code, type assertions, and tool configs
npm run coverage                  # Coverage with enforced minimums
npm run format:check              # Check formatting without changing files
npm run check                     # All checks, including build and npm archives
```

`npm run format` applies Prettier. The coverage floors are 90% for statements and
lines, and 80% for branches and functions. Coverage includes source files that were
not imported by a test; type-only files and the unfinished, unexported `join`
implementation are excluded.

One regression test in `watch-consistency.test.ts` is temporarily skipped because
of the known ordering issue with nested watchers on sibling adapters. Keep the
test body and re-enable it when that runtime issue is addressed. The other tests
in that file remain active.

## Build and type checking

`npm run build` builds the workspaces in their declared order, starting with
`core`, whose declarations are needed by the bindings. After that, an individual
package can be rebuilt with `npm run build --workspace @renewx/vue3`.

All packages use the root `tsdown.config.ts`, invoked from their workspace
directory. Output remains **ES2015 ESM**, with minification and linked source maps.
Peer dependencies remain external and the packages have no runtime dependencies
of their own. The shared build copies the root license into each package.

The package tsconfig files contain production sources only. Their declaration
output is bundled into one `dist/index.d.ts` per package. Unit tests use source
aliases; the root TypeScript project checks those tests, including `expectTypeOf`
assertions, without emitting files.

`tsconfig.tools.json` checks the Vitest and tsdown configuration separately.
All TypeScript checks include dependency declarations.

## Validate distributable packages

```sh
npm run pack            # Build, validate, and save all archives in artifacts/
npm run check:packages  # Repeat archive and README checks after an existing build
npm run check:peers     # Check minimum peers using the validated archives
```

Archive validation requires `tar`, available on the supported macOS development
environment and Ubuntu CI runners. It checks the actual `.tgz` contents with
publint and Are the types wrong?, parses the published JavaScript as ES2015, and
checks licenses, source maps, and external imports. A temporary consumer then
checks the public types with both `NodeNext` and `bundler` resolution and exercises
the three packages together. These checks use the archives without source aliases.
Failed archive validation removes the generated archives.

### README examples

`npm run check:packages` extracts examples from the root README and the README
inside each npm archive. Write each `ts` or `typescript` block as a standalone
module with its own imports. For `vue` blocks, use `<script setup lang="ts">`
and a template. The Vue compiler inlines the template before type checking.

The consumer checks these examples against the packed declarations in both
resolution modes without running the examples. Each generated filename includes
the first line of the example in its README. TypeScript blocks also retain their
original line numbers. For Vue, diagnostic lines refer to the compiled component.

### Minimum peer versions

The peer check additionally needs access to the npm registry. It installs the
following combinations into temporary directories, leaving the workspace and its
lockfile unchanged:

| Binding          | Core  | Vue   |
| ---------------- | ----- | ----- |
| `@renewx/vue3`   | 0.1.4 | 3.3.1 |
| `@renewx/logger` | 0.2.0 | —     |

Both combinations receive type and runtime checks. Their type checks use
`bundler`, because the older published core declarations contain extensionless
imports. `NodeNext` checks use the newly built core instead. When changing peer
ranges, update these fixtures and validate the new boundaries. Core 0.4 and Vue 4
are excluded until their compatibility has been established.

## Release workflow

CI runs on pushes and pull requests. The three existing manual **Build and
Publish** workflows reuse the same validation workflow and publish the resulting
archive. The publishing job does not rebuild the package.

Before a release, update the appropriate package versions and lockfile, review
peer ranges, and commit the release changes. Existing `core:patch`, `core:minor`,
`logger:patch`, and `vue3:patch` commands are available. Tooling updates do not
automatically change published package versions.

The package exports now expose the root API and `package.json`. Deep imports from
`dist/*` paths are no longer supported; account for this when choosing
the next release version. Consumers should import public values and types from
`@renewx/core`, `@renewx/logger`, or `@renewx/vue3`.

After reviewing the release commit, run the corresponding manual workflow in
GitHub Actions. Authentication continues to use the `NPM_TOKEN_PUBLIC` secret,
with provenance enabled. Trusted Publishing is not configured by this migration.

Use `npm run deps:check` to inspect available dependency updates without editing
manifests. Update Vitest and its coverage provider together, keep Node types on
the Node 24 line, and run both `npm run check` and `npm run check:peers` after
dependency changes.
