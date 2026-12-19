# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added

- Data model types (`Catalog`, `Product`, `Brand`, `Theme`, `PageSpec`, `PageTemplate`) and `validateCatalog`, which returns a normalized copy, warnings for recoverable problems, and every fatal problem with its field path.
- Theme system: `defaultTheme`, `resolveTheme`, `themeToCss` (palette and fonts become CSS custom properties; unsafe values are rejected).
- Built-in templates: `cover`, `product-hero`, `product-detail`, `product-grid`, `contact`, plus custom templates through `options.templates`.
- `renderCatalogHtml`: one self-contained HTML document with print CSS for Letter and A4, escaped text, and a placeholder for missing images.
- Sample catalog in `examples/sample-catalog.json`.
- Package scaffold: TypeScript (strict), `tsup` ESM and CJS build with type declarations, Vitest, ESLint, Prettier.
- `Result`, `CatalogError`, `ok`, and `err` helpers.
- GitHub Actions CI (format, lint, typecheck, test, build on Node 20 and 22).
