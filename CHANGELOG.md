# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added

- QR codes: `generateQrSvg` (SVG with the required 4-module quiet zone, drawn as a single path), `link.qr` for a code beside any product link, `product.qrTarget` for a "Scan to order" code, and the `qr` render option (`sizeMm`, `errorCorrection`, `dark`, `light`). QR colors default to the theme and fall back to a scannable pair when contrast is too low.
- `catalog.link`: the online version of the catalog, shown on the cover and contact page, with an optional QR code.
- `utm` render and export option: adds `utm_*` parameters to http(s) links and QR codes without overwriting existing ones. The printed address stays clean.
- "Where to buy" links render as buttons on screen and as underlined text with the readable address in print.
- Template context gains `trackUrl` and `qrCode` for custom templates; labels gain `scanToOrder` and `scanToView`.
- Runtime dependency `qrcode`.

### Changed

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
