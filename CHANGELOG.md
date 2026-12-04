# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

## [3.0.0](https://github.com/UrielCuriel/i18n_modern/compare/v2.1.0...v3.0.0) (2026-12-04)

### ⚠ BREAKING CHANGES

- fallback is resolved when a key is read (`es-MX → es → default`) instead of merged when a locale is loaded
- loading a locale twice adds to it instead of replacing it
- conditions are evaluated against the values: `===` compares real value types and an unquoted word no longer matches everything
- `MAX_CACHE_SIZE` is removed
- the package is ESM only, with an `exports` map
- a `Date` value is shown as a localized date and `[name:format]` placeholders are formats

### Features

- compile messages on load, fallback chain, runtime build and Bun tooling ([f7a5a15](https://github.com/UrielCuriel/i18n_modern/commit/f7a5a15bb19d24b76c6be0220885fdd84f74645a))
- placeholder formats and React, Vue and store bindings ([a644644](https://github.com/UrielCuriel/i18n_modern/commit/a644644efe90039bf8b60bfb2bd81a521d4c77c1))

## [2.1.0](https://github.com/UrielCuriel/i18n_modern/compare/v2.0.3...v2.1.0) (2025-11-14)

### Features

- **readme:** add framework integration section and new configuration-based API examples ([cb31c64](https://github.com/UrielCuriel/i18n_modern/commit/cb31c64d3dc6010a63baec3fbddbe3193cb4c116))
- **version:** add static method to retrieve build version ([b666efd](https://github.com/UrielCuriel/i18n_modern/commit/b666efda111d3a7b50f79852f0247372e449b1d4))

### [2.0.3](https://github.com/UrielCuriel/i18n_modern/compare/v2.0.2...v2.0.3) (2025-11-14)

### [2.0.2](https://github.com/UrielCuriel/i18n_modern/compare/v2.0.1...v2.0.2) (2025-11-14)

### Features

- **evaluator:** enhance evaluator for strict equality checks ('===') ([3028363](https://github.com/UrielCuriel/i18n_modern/commit/3028363bd2e3f0539f219d5e5e9606fe101206e0))

### [2.0.1](https://github.com/UrielCuriel/i18n_modern/compare/v1.0.0...v2.0.1) (2025-11-14)

### Features

- add benchmarking for expression evaluator and i18n translations ([6957a69](https://github.com/UrielCuriel/i18n_modern/commit/6957a6985e89c9ad8f807c153248b810f79004f3))
- add documentation ([46f7077](https://github.com/UrielCuriel/i18n_modern/commit/46f7077e641a9782e51082f16b58417d9afd5dcd))
- add husky and standard version ([49b3cf5](https://github.com/UrielCuriel/i18n_modern/commit/49b3cf5b597d6215c0f34b6db8ccbe1d12020c5c))
- **i18n:** add notifications and status translations with context handling ([3e48086](https://github.com/UrielCuriel/i18n_modern/commit/3e48086ede6e4b51a71cbb0a1659c94a110a3cb7))

### Bug Fixes

- corregir la importación de i18nModern en las pruebas unitarias ([59abecb](https://github.com/UrielCuriel/i18n_modern/commit/59abecb57d4bbdbd314a49f7f4182b65eb3959bf))
- corregir la referencia a la clase I18nModern en la documentación y actualizar la configuración del compilador para usar la resolución de módulos 'Bundler' ([3b90075](https://github.com/UrielCuriel/i18n_modern/commit/3b90075e158706765317195220fb3a01b18106af))
- modified regex to validate keys before using eval function ([f63b3bf](https://github.com/UrielCuriel/i18n_modern/commit/f63b3bfeb75b225db90a5361150365acbe88cc76))
- update build script and improve server stop behavior in tests ([680dffb](https://github.com/UrielCuriel/i18n_modern/commit/680dffbd1d51f6c1cf7c16ebbb8c71134d1e1e3b))
- use deterministic cache key approach to avoid JSON.stringify issues ([40e572f](https://github.com/UrielCuriel/i18n_modern/commit/40e572f957a3eefd928938f98eca088c40cbee4e))

## [2.0.0] - 2025-11-04

### Breaking Changes

- **Class naming convention:** The main class has been renamed from `i18nModern` to `I18nModern` to follow PascalCase convention for TypeScript/JavaScript classes. See [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md) for detailed migration instructions.

```typescript
// Before (v1.x)
import { i18nModern } from "i18n_modern";
const i18n = new i18nModern("en-US", locales);

// After (v2.0.0)
import { I18nModern } from "i18n_modern";
const i18n = new I18nModern("en-US", locales);
```

### Added

- Migration guide for breaking changes
- Changelog documentation

### Changed

- Class naming to follow TypeScript/JavaScript conventions

## [1.1.0](https://github.com/UrielCuriel/i18n_modern/compare/v1.0.0...v1.1.0) (2021-07-27)

### Features

- add documentation ([46f7077](https://github.com/UrielCuriel/i18n_modern/commit/46f7077e641a9782e51082f16b58417d9afd5dcd))
- add husky and standard version ([49b3cf5](https://github.com/UrielCuriel/i18n_modern/commit/49b3cf5b597d6215c0f34b6db8ccbe1d12020c5c))

### Bug Fixes

- modified regex to validate keys before using eval function ([f63b3bf](https://github.com/UrielCuriel/i18n_modern/commit/f63b3bfeb75b225db90a5361150365acbe88cc76))

---

## [1.x.x] - Previous versions

See git history for details on earlier versions.
