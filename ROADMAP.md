# Roadmap

Plan for `@richardmcquiston01/create-printable-catalog`. Items are ordered by priority within each phase. Check items off as they ship and record them in [CHANGELOG.md](CHANGELOG.md).

## Vision

A drop-in NPM package that turns product data into a professional catalog to show potential clients. The same catalog can be printed, linked from a website, or deployed as a website. Each product can show images, features, customization options, and a description, plus optional purchase links and QR codes. The host project supplies and saves the data; this package only formats and exports it.

## Non-goals

- Storing, syncing, or editing catalog data (the caller owns persistence).
- A hosted service, database, or CMS.
- A full visual page designer (templates and theme tokens cover the need).
- E-commerce checkout or inventory.

## Phase 0: Foundation

- [x] Scaffold package: `package.json` (name, `exports`, `files`, `engines`), strict `tsconfig`, `tsup` ESM + CJS build with `.d.ts`.
- [x] Vitest, ESLint, Prettier wired up; CI workflow on pull requests (build, lint, test).
- [x] Fill in README sections: Prerequisites, Installation, Usage, Examples.
- [ ] Decide and document supported browsers for the HTML output (Node 20+ is documented).

## Phase 1: Data model and rendering core (MVP)

- [x] Define `Catalog`, `Product`, `Brand`, `Theme`, and `TemplateConfig` types, with runtime validation and descriptive error messages.
- [x] Product fields: id, name, description, images (with alt text), features, customization options (name plus choices), optional SKU and price, optional links, optional QR targets.
- [x] Theme system: color palette, font selection(s), logo → CSS custom properties.
- [x] Template registry with first templates (passed per call through `options.templates`, no global state): cover, product page (hero image), product grid, product detail, contact/back page.
- [x] `renderCatalogHtml(catalog, options)` returns a complete, self-contained HTML document that prints correctly.
- [x] Print CSS: Letter and A4, margins, page breaks, no split product blocks, print-safe colors.
- [x] Result-style return values (`{ ok, value | error }`) with warnings for non-fatal problems (missing image, bad link, missing alt text). Long-text warnings are still open.
- [x] Sample catalog in `examples/` with fictional products.

**Done when:** one function call turns a JSON catalog into an HTML file that looks professional on screen and in the browser's print preview.

## Phase 2: Exports

- [x] Single-file HTML export (images and fonts inlined).
- [x] Static-site export: folder with `index.html`, assets, and optional per-product pages.
- [x] Zipped static-site export (`Buffer`/`Uint8Array` returned; the caller saves it).
- [x] PDF export via optional peer dependency (Playwright or Puppeteer), lazy-loaded, with a clear error if it is not installed.
- [x] Output targets for a website: relative asset paths, configurable `baseUrl`, and a link-friendly standalone PDF.
- [x] Image handling: remote URLs, local paths (confined to a base folder), in-memory buffers, and data URIs; inlining; a maximum file size.
- [ ] Image resizing and re-encoding to keep print files light (needs an image library such as `sharp`, probably an optional peer).

**Done when:** the same catalog exports to PDF, single-file HTML, and a zipped site that can be deployed unchanged.

## Phase 3: Links and QR codes

- [x] Per-product "Where to buy" links (label + URL), shown in HTML as buttons and in print as readable text.
- [x] QR code generation (SVG) per link, with configurable size, error correction, and colors that match the theme.
- [x] Catalog-level QR/link (for example the live online version of the catalog) on the cover or back page.
- [x] Optional UTM parameter appending for tracking links.

## Phase 4: Templates and design quality

- [x] More page templates: section divider, two-column feature page, comparison table, gallery, customization options page, table of contents.
- [x] Multiple built-in themes and ready-to-use font pairings; Google Fonts and local font files supported.
- [x] Per-page template selection and per-product overrides.
- [x] Custom template API so callers can register their own templates, with documented contract and types.
- [x] Automatic table of contents and page numbers; running headers and footers.
- [x] Visual regression tests: opt-in `npm run test:visual` compares page screenshots with local baselines (not run in CI, because results depend on installed fonts).
- [x] Accessibility pass: alt text, contrast checks, semantic structure, reading order.

## Phase 5: Integration experience

- [x] Framework-neutral preview helper (returns HTML for an iframe) and optional React component entry point.
- [x] Integration guides: plain Node script, Next.js route handler, Vite single-page app. The Next.js and Vite snippets are not yet run inside those frameworks.
- [x] Optional CLI wrapper: `create-printable-catalog build catalog.json --pdf --zip`.
- [x] JSON Schema published for editor autocomplete and validation of catalog files.
- [x] Localization-ready labels (for example "Features", "Options", "Scan to order") and RTL support. Bundled translations (es, fr, de, ar) need native review.
- [x] Optional price/currency formatting with `Intl`.

## Phase 6: Demo and launch

- [x] Demo site (GitHub Pages via the **Demo** workflow) showing theme switching, template selection, live preview, and export buttons. It deploys after you set Pages > Source to "GitHub Actions".
- [x] Demo uses only fictional products and generated images.
- [x] Expanded docs in `docs/`: API reference, theming guide, template authoring guide, export recipes. (A separate docs site is not planned.)
- [x] Add the standard donation block to the demo.
- [ ] 1.0.0 release: API review, changelog, npm publish with provenance, tagged GitHub release. The version is bumped to 1.0.0 and the changelog is dated; the workflow and checklist are ready ([docs/releasing.md](docs/releasing.md)). Publishing the GitHub release (which runs the npm publish) is yours to trigger; tick this item after it succeeds.

## Later ideas

- Page-level layout editor hooks for host apps that want drag-and-drop on top of this package.
- Export to EPUB or print-vendor presets (bleed and crop marks, CMYK-friendly output).
- Bulk import helpers (CSV/Excel → `Catalog` mapping), kept in a separate entry point.
- Multi-catalog bundles and versioned/seasonal catalog variants.
- Optional analytics hooks for the deployed HTML version.

## Open questions

- Which PDF engine is the default: Playwright (bundled browser management) or Puppeteer? Or support both behind one adapter?
- ~~Zod versus a hand-written validator?~~ Resolved in Phase 1: hand-written, so the package has no runtime dependencies yet. Revisit if the schema grows much larger.
- Should the demo live in this repo (`/demo`, excluded from the package) or its own repo on Vercel?
- Minimum print target: Letter and A4 only, or also tabloid/A3 and custom sizes?
