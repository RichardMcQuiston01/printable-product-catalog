# CLAUDE.md

Guidance for Claude Code when working in this repository. See [ROADMAP.md](ROADMAP.md) for planned work and [README.md](README.md) for the public description.

## Project

`@richardmcquiston01/create-printable-catalog` is an NPM package that turns product data into a professional, client-ready product catalog.

The catalog must work three ways from the same source:

1. **Printed** (PDF / browser print, paged, print-safe CSS)
2. **Linked** from a website (a standalone PDF or HTML file)
3. **Deployed** as a website (static HTML bundle, zipped or as a folder)

Each product can show images, description, features, and customization options. Products can optionally carry links and/or QR codes to where they are sold.

## Core principles

- **Library first.** The package is embedded in other projects. No servers, no CLI-only flows, no global state. A CLI may wrap the API later, never the reverse.
- **The caller owns the data.** The package never persists, fetches, or stores catalog data. Callers pass in plain JSON-serializable objects and receive strings, buffers, or files back. Saving is the caller's job.
- **One source, many outputs.** Render once to a single HTML document model. PDF and static-site exports are derived from it, so they cannot drift apart.
- **Framework-agnostic core.** The core must run in plain Node and not depend on React, Next.js, or Vite. Framework helpers (for example a React preview component) live in separate entry points.
- **Heavy dependencies are optional.** The PDF engine (Playwright or Puppeteer) is an optional peer dependency, loaded lazily. HTML-only users must not install a browser.
- **Exports return data, not files.** Export functions return strings, bytes, or a list of files. They never write to disk; the caller does. Node-only modules (`node:fs`, `node:module`) are imported lazily inside the functions that need them so `renderCatalogHtml` stays environment-neutral.
- **Fail soft.** Functions return a value the caller checks (a `Result`-style object: `{ ok: true, value }` or `{ ok: false, error }`) instead of throwing across the public API. A bad product or missing image produces a warning and a placeholder where possible, not a failed build.

## Architecture (target)

```
src/
  index.ts            Public API for Node (named exports only); re-exports browser.ts
  browser.ts          Browser-safe API (render, validate, preview, themes, QR). Must never import node:*, export/, assets/, or cli/ (a test enforces it)
  preview/            renderCatalogPreview: HTML plus iframe attributes
  react/              Optional React entry (CatalogPreview), React is an optional peer
  cli/                Command-line wrapper over the public API (run.ts is testable, main.ts is the bin)
  schema/             Types + runtime validation for Catalog, Product, Brand, Template config
  theme/              Brand tokens: palette, fonts, logo -> CSS custom properties; presets, font pairings, contrast checks
  templates/          Page templates: pure functions (data, theme) -> HTML string (one file per newer template; shared.ts has helpers)
  render/             Compose pages into one HTML document + print CSS (@page, breaks); plan-pages (defaults, contents, numbering), chrome (header/footer), google-fonts (link tags)
  assets/             sniff (type from bytes), resolve-asset (data/memory/file/http), prepare-assets
  export/
    options.ts        Shared export options
    single-file.ts    One HTML file with images and fonts inlined
    static-site.ts    index.html + hashed assets + optional product pages (returns files, writes nothing)
    zip.ts            Zipped static site (fflate)
    pdf.ts            PDF via optional Playwright/Puppeteer, loaded lazily
  qr/                 QR codes as SVG (qrcode for the matrix, our own SVG writer)
  validate/           Hand-written validation + descriptive, path-based error messages
  utils/              HTML escaping and URL safety checks
test/                 Vitest unit + snapshot tests; test/visual is an opt-in screenshot comparison (baselines are local, gitignored)
docs/                 Guides shipped in the package (api, theming, custom-templates, export-recipes, integration) plus releasing.md
demo/                 Vite + React demo for GitHub Pages; not published (outside the `files` allow-list). Uses only the browser entry points
examples/             Minimal sample catalogs used by tests and the demo
catalog.schema.json   JSON Schema for catalog files (ships in the package; keep it in step with validate/ and test/schema.test.ts)
```

Keep this layout as the code is built; update this section when it changes.

### Key concepts

- **Catalog** → brand, cover, optional sections/categories, products, back page.
- **Product** → id, name, description, images, features, customization options, optional links and QR targets, optional price/SKU.
- **Template** → decides where text and images go on a page. Built-in templates are `cover`, `product-hero`, `product-grid`, `product-detail`, `contact`, `section-divider`, `feature-columns`, `comparison-table`, `gallery`, `customization-options`, and `table-of-contents`. Callers add or replace templates per call with `options.templates` (there is no global registry).
- **Theme** → color palette, font selection(s), logo. Becomes CSS variables; templates never hardcode colors or fonts.

## Tech stack

- TypeScript (strict), ESM first with a CJS build, shipped with `.d.ts` files.
- Build: `tsup`. Test: `vitest`. Lint/format: Prettier (see `.prettierrc.json`) plus ESLint.
- Runtime dependencies are minimal and justified. `fflate` (zip), `qrcode` (QR matrix). Validation is hand-written.
- Optional peers: `playwright` or `puppeteer` (PDF), `react` (the `/react` entry only).
- Entry points: `.` (Node), `./browser`, `./react`, plus the `create-printable-catalog` bin. The CLI wraps the API, never the reverse.
- Print layout uses CSS Paged Media (`@page`, `break-inside`, bleed/margins); do not rely on screen-only layout.
- Demo is a separate concern (GitHub Pages or a separate repo on Vercel). Keep demo code out of the published package (`files` allow-list in `package.json`).

## Code style

- Follow the Google TypeScript Style Guide. Omit trivially inferred types; annotate exported APIs.
- Named exports only; no default exports.
- Descriptive names, camelCase in TypeScript. Files in kebab-case.
- Functions return a value the caller checks. Error messages are descriptive: say what was wrong, which field or product, and how to fix it.
- Catch errors, then continue if possible (warn and use a fallback) or exit gracefully.
- No `any`. Prefer small pure functions; keep I/O at the edges (`assets/`, `export/`).
- Comments explain why, not what.
- Any JSON data shape that ships with the package (for example example catalogs) uses JSON, not XML or SOAP.

## Output quality bar

The output is shown to potential clients, so visual quality is a feature, not polish:

- Images: preserve aspect ratio, `object-fit`, sensible fallbacks, no stretched or pixelated output. Support resolution hints for print (≥ 150 DPI target).
- Typography: embed or reliably load fonts so PDF and HTML match.
- Print: correct page size (Letter and A4), margins, no orphaned headings, no products split across pages when avoidable.
- Accessibility: alt text, sufficient contrast, semantic HTML, and logical reading order in the HTML export.
- QR codes: vector (SVG) output, quiet zone preserved, enough contrast to scan when printed.

## Commands (once scaffolded)

```bash
npm install
npm run build        # tsup
npm test             # vitest
npm run lint
npm run format       # prettier --write
```

Do not invent scripts that do not exist yet; check `package.json` first.

## Git workflow

Follow `.claude/skills/git-workflow/SKILL.md`:

- Branches: `main` (live), `dev`, optional `staging`. Work on `feature/<name>` or `hotfix/<name>`.
- Conventional Commits, summary ≤ 50 characters, body explains why.
- Merge PRs with a merge commit; do not squash or rebase; do not delete branches.
- When running as a cloud session, develop on the branch the session assigns.

## Security

- Catalog data is untrusted. Escape every string with `escapeHtml` before putting it in HTML, and validate URLs (`isSafeImageSrc`, `isSafeLinkUrl`) and theme values (colors, font stacks) before they reach markup or CSS.
- Asset loading is confined: local files must resolve (after symlinks) inside `baseDir`, only http(s) is downloaded, sizes are capped, and file types come from the bytes, never from names or headers. Embedded fonts and font URLs are checked before they enter CSS.
- QR colors, UTM values, and sizes are validated before use. A QR code must be dark-on-light with at least 4:1 contrast, and its quiet zone is never removed; only absolute URLs get QR codes.
- Layout CSS uses logical properties (`inline-start`, `inset-inline`), never `left`/`right`, so RTL works.
- Templates must use only theme CSS variables, never literal colors or fonts. Template `css` is rejected if it contains `</style` or `<!--`.
- Google Fonts: family names and weights are validated before they reach a URL; downloaded font files must come from `fonts.gstatic.com` and are checked by their bytes.

## Rules for changes

- Keep the public API small and stable; anything exported is a commitment. Mark experimental exports clearly.
- Add or update tests with every behavior change. Use snapshot tests for template HTML and a visual check for PDFs. QR changes must keep the scan round-trip test (`test/qr.test.ts`) passing.
- Update `CHANGELOG.md` for user-visible changes and tick items in `ROADMAP.md` when completed.
- Never commit secrets, `.env` files, or customer data. Sample data uses fictional products and licensed or generated images only.
- Preserve the README's donation block and license/copyright sections.
- Publishing follows the npm-registry conventions (semver, `files` allow-list, provenance). Do not publish without being asked.
