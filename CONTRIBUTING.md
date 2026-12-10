# Contributing to Udodi Select

Thanks for helping improve Udodi Select. This repository contains the Udodi Select component package, its public type declarations, build scripts, and tests. For component behavior and usage, start with the [README](./README.md) and the [full Udodi Select guide](https://udodi.dev/udodi-select/).

## Development setup

The CI workflow uses Node.js 24 and npm. Clone the repository, install the lockfile dependencies, and create a feature branch from `develop`:

```sh
git checkout develop
git pull origin develop
git checkout -b feature/describe-your-change
npm ci
```

Keep `package-lock.json` in sync when dependency changes are intentional. Udodi is a peer dependency; the component build treats it as an external package.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/select.js` | Select component state, props, interactions, and Udodi Forms adapter. |
| `src/options.js` | Option normalization and value helpers. |
| `src/coordination.js` | Shared open-select coordination and anchored popup positioning. |
| `src/index.js` | Public JavaScript exports. |
| `src/index.d.ts` | Public TypeScript declarations. |
| `test/component.test.js` | Component, selection, FormData, and form-controller coverage. |
| `test/package.test.js` | Package entry point, declarations, and generated output checks. |
| `scripts/postbuild.js` | Copies package files and validates build metadata and exports. |
| `dist/` | Generated package output; do not edit or commit it. |

## Make and verify a change

Run the test suite and build before opening a pull request:

```sh
npm test
npm run build
```

`npm test` invokes the `pretest` lifecycle, which builds the package before Vitest runs. Running `npm run build` separately also verifies the distribution-generation step required by CI.

The tests run in Vitest with a happy-dom environment for DOM behavior. Add or update coverage when changing selection semantics, keyboard behavior, form synchronization, popup coordination, declarations, or package output. There is no lint script configured in this package.

## Implementation guidelines

- Preserve Udodi conventions: use the existing component, binding, directive, and lifecycle APIs.
- Keep `udodi` external in the bundle and maintain the declared peer dependency range.
- Keep the public declarations in `src/index.d.ts` aligned with the runtime API and package exports.
- Keep the package consumer-styled; do not add default visual CSS unless the public design contract changes intentionally.
- Preserve native `FormData` serialization and Udodi Forms behavior when changing value handling.
- For popup changes, account for teleportation, viewport collision handling, scrolling, resize updates, and cleanup.
- Do not edit generated files in `dist/`; change their source and regenerate them with `npm run build`.
- Keep pull requests focused and include tests and documentation for user-visible behavior changes.

## Branches, commits, and pull requests

Create feature or fix branches from `develop`. Pull requests should target `develop`, follow the repository's [pull request template](./.github/pull_request_template.md), and include no unrelated changes. CI checks both tests and the build.

Use clear commit messages. Conventional prefixes are encouraged:

```text
feat: add grouped option support
fix: preserve selection after options update
docs: clarify form controller synchronization
test: cover popup collision behavior
refactor: simplify option normalization
```

## Releases

Releases are maintainer-managed. The GitHub Actions release workflow publishes to npm when a `v*` tag is pushed. The tag version must match the `version` in `package.json`; for example, package version `1.2.0` uses tag `v1.2.0`. The workflow creates the GitHub Release after publishing. Contributors should not publish directly to npm or create release tags unless a maintainer asks them to.

## Project standards

Please keep discussions constructive and follow the repository's [Code of Conduct](./CODE_OF_CONDUCT.md).
