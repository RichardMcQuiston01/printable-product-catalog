# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

## [1.0.0] - 2026-12-29

First stable release. Everything exported from `.`, `./browser`, and `./react` is now public API and follows semver; `templateHelpers` stays experimental. See [docs/api.md](docs/api.md).

### Added

- `demo/`: a Vite and React demo (layout, theme, fonts, page size, language, live preview, HTML download, print to PDF) that uses only fictional sample data, with the standard donation card. The **Demo** workflow publishes it to GitHub Pages.
- Docs: `docs/api.md`, `docs/theming.md`, `docs/export-recipes.md`, and `docs/releasing.md`.
- **Release** workflow: publishes to npm with provenance when you publish a GitHub release (never on ordinary pushes). CI also builds the demo.
- `repository`, `homepage`, `bugs`, and `funding` in `package.json`; `.github/FUNDING.yml`.

- `@richardmcquiston01/create-printable-catalog/browser` entry point (no Node dependencies; checked by a test and a browser bundle) and `renderCatalogPreview`, which returns the HTML, page count, and iframe attributes.
- `@richardmcquiston01/create-printable-catalog/react` entry point with a `CatalogPreview` component (React 18+, optional peer dependency).
- Command line `create-printable-catalog` with `build` (HTML, site, zip, PDF) and `validate`.
- `catalog.schema.json` (JSON Schema, draft-07) for editor autocomplete; tests check it against the examples and the validator.
- Localization: bundled labels for `en`, `es`, `fr`, `de`, `ar` (`localeLabels`, `labelsForLanguage`), used automatically for `lang`; `dir` option, with `rtl` chosen from the language.
- `priceAmount`, `currency` (product or catalog), and the `locale` option: prices formatted with `Intl.NumberFormat`.
- `docs/integration.md`: Node, Next.js, Vite, CLI, and editor setup.

- Templates: `section-divider`, `feature-columns`, `comparison-table`, `gallery`, `customization-options`, and `table-of-contents`; page fields `subtitle`, `items`, and `toc`.
- Per-product `template` and catalog `productTemplate` (used when `pages` is not set); unknown ones report their field path.
- `tableOfContents: true` adds a linked contents page with page numbers (and continuation pages); sections group entries.
- `chrome` render option: running header and footer, page numbers. Cover and divider pages hide them.
- Theme presets `classic`, `modern`, `earthy`, `bold` and font pairings (`system-serif`, `system-sans`, `editorial`, `modern`, `warm`, `literary`), exported as `builtInThemes` and `fontPairings`.
- Google Fonts: `googleFonts` renders `<link>` tags; in exports it downloads and embeds the files (`googleFontSubsets`). `fontFaces` accepts `unicodeRange`.
- `checkThemeContrast`, and contrast and font-loading warnings during rendering.
- Custom template API: `css`, `chrome`, `section`, `outlineTitle`, and context fields `pageNumber`, `section`, `outline`, `outlinePart`, `warn`; experimental `templateHelpers`; guide in `docs/custom-templates.md`.
- PDF export writes a tagged PDF with bookmarks.
- Opt-in visual regression tests (`npm run test:visual`), `examples/template-showcase.json`, dev dependencies `pixelmatch` and `pngjs`.

- QR codes: `generateQrSvg` (SVG with the required 4-module quiet zone, drawn as a single path), `link.qr` for a code beside any product link, `product.qrTarget` for a "Scan to order" code, and the `qr` render option (`sizeMm`, `errorCorrection`, `dark`, `light`). QR colors default to the theme and fall back to a scannable pair when contrast is too low.
- `catalog.link`: the online version of the catalog, shown on the cover and contact page, with an optional QR code.
- `utm` render and export option: adds `utm_*` parameters to http(s) links and QR codes without overwriting existing ones. The printed address stays clean.
- "Where to buy" links render as buttons on screen and as underlined text with the readable address in print.
- Template context gains `trackUrl` and `qrCode` for custom templates; labels gain `scanToOrder` and `scanToView`.
- Runtime dependency `qrcode`.

### Changed

- Layout CSS uses logical properties (`inset-inline`, `border-inline-start`, ...), so pages mirror correctly in right-to-left languages. Left-to-right output looks the same.
- `<html>` now carries a `dir` attribute.
- With a `lang` that has bundled labels, template text is translated automatically (pass `labels` to override).
- The package is built from three entry points plus the CLI; the published files now include `catalog.schema.json` and `docs/`.
- Pages have `id="page-N"` for in-document links; the footer is hidden from screen readers; product grids without a title get a hidden `<h2>`; the cover no longer renders a footer.
- `.sr-only` and visible focus styles added to the base CSS.
- Product hero pages now let the image fill the space left over, so added links and QR codes never push content off the page.
- Exports: `exportSingleFileHtml` (images and fonts inlined), `exportStaticSite` (`index.html`, hashed assets, optional per-product pages, optional `baseUrl`), `exportZip` (reproducible zip bytes), and `exportPdf` (Playwright or Puppeteer, loaded only when used).
- Asset loading from data URIs, in-memory buffers (`assets`), local files confined to `baseDir`, and http(s) URLs, with content-based type detection and a `maxAssetBytes` limit.
- Font embedding through `fontFaces`, usable in `renderCatalogHtml` (URLs) and in exports (files are read and embedded for you).
- `productHref` render option, which links product names in grid pages to product pages.
- `examples/build-sample.mjs` (`npm run example`) writes every export of the sample catalog to `examples/out/`.
- Runtime dependency `fflate` (zip); optional peers `playwright` and `puppeteer`.
- Data model types (`Catalog`, `Product`, `Brand`, `Theme`, `PageSpec`, `PageTemplate`) and `validateCatalog`, which returns a normalized copy, warnings for recoverable problems, and every fatal problem with its field path.
- Theme system: `defaultTheme`, `resolveTheme`, `themeToCss` (palette and fonts become CSS custom properties; unsafe values are rejected).
- Built-in templates: `cover`, `product-hero`, `product-detail`, `product-grid`, `contact`, plus custom templates through `options.templates`.
- `renderCatalogHtml`: one self-contained HTML document with print CSS for Letter and A4, escaped text, and a placeholder for missing images.
- Sample catalog in `examples/sample-catalog.json`.
- Package scaffold: TypeScript (strict), `tsup` ESM and CJS build with type declarations, Vitest, ESLint, Prettier.
- `Result`, `CatalogError`, `ok`, and `err` helpers.
- GitHub Actions CI (format, lint, typecheck, test, build on Node 20 and 22).
