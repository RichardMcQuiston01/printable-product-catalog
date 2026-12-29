# API reference

Every operation that can fail returns a `Result` (rendering, validation, QR, and the exports; the exports return it inside a `Promise`, so `await` them). Check `ok` before using `value`; `warnings` lists soft problems (a missing image, a font that could not load) that did not stop the build. The theme helpers below are plain functions that return their value directly.

```ts
type Result<T> =
  | { ok: true; value: T; warnings: string[] }
  | { ok: false; error: CatalogError; warnings: string[] };

interface CatalogError {
  code: string; // stable, for example "invalid-page-size"
  message: string; // says what is wrong and how to fix it
  path?: string; // for example "products[2].images[0]"
  details?: CatalogError[]; // every problem found, when there are several
}
```

## Entry points

| Import                                                             | Runs in           | Contains                                                  |
| ------------------------------------------------------------------ | ----------------- | --------------------------------------------------------- |
| `@richardmcquiston01/create-printable-catalog`                     | Node 20+          | Everything below, including exports and PDF.              |
| `@richardmcquiston01/create-printable-catalog/browser`             | Any JS runtime    | Rendering, validation, preview, themes, QR. No Node code. |
| `@richardmcquiston01/create-printable-catalog/react`               | Browsers, Next.js | `CatalogPreview`. React 18+ is an optional peer.          |
| `@richardmcquiston01/create-printable-catalog/catalog.schema.json` | Editors, CI       | JSON Schema for catalog files.                            |

The package never reads or writes your data on its own. You pass plain objects in and save what comes back.

## Rendering (browser-safe)

### `renderCatalogHtml(catalog, options?)` → `Result<string>`

Renders one complete HTML document: paged, print-ready CSS, images by reference. Use it when you serve or save the string yourself. Images stay as the addresses in your data (use an export function to embed them).

### `renderCatalogPreview(catalog, options?)` → `Result<CatalogPreview>`

The same HTML plus `pageCount`, `title`, and `iframe: { srcdoc, sandbox: '', title }`. The empty `sandbox` is deliberate: the document needs no scripts, so everything stays blocked.

### `validateCatalog(input)` → `Result<Catalog>`

Checks untrusted data and returns the typed catalog. `error.details` lists every problem with its path. Rendering and exports validate for you, so call this only to give users early feedback.

### `generateQrSvg(text, options?)` → `Result<string>`

A vector QR code that always keeps its quiet zone. Options: `errorCorrection`, `dark`, `light`, `sizeMm`, `label`. This function draws the colors you give it, so check them yourself. `renderCatalogHtml` and the exports replace QR colors that would not scan (under 4:1 contrast, or light on dark) with black on white and a warning.

### `RenderOptions`

| Option        | Default   | Meaning                                                                             |
| ------------- | --------- | ----------------------------------------------------------------------------------- |
| `pageSize`    | `letter`  | `letter` or `a4`.                                                                   |
| `lang`        | `en`      | `<html lang>`; also picks bundled labels (`en`, `es`, `fr`, `de`, `ar`).            |
| `dir`         | from lang | `ltr` or `rtl`.                                                                     |
| `locale`      | `lang`    | Formats `priceAmount` with `Intl.NumberFormat`.                                     |
| `theme`       | catalog's | `{ preset, fontPairing, palette, fonts }` applied over the catalog theme.           |
| `templates`   | none      | Custom or replacement templates by id. See [custom templates](custom-templates.md). |
| `labels`      | bundled   | Overrides built-in text such as "Features".                                         |
| `fontFaces`   | none      | `@font-face` rules; `src` must already be a URL here.                               |
| `googleFonts` | none      | Google Fonts `<link>` tags (needs internet when the page opens).                    |
| `chrome`      | brand     | Running `header`, `footer`, and `pageNumbers`.                                      |
| `productHref` | none      | Links product names in grids to per-product pages.                                  |
| `qr`          | auto      | `errorCorrection`, `sizeMm`, `dark`, `light`.                                       |
| `utm`         | none      | Tracking parameters added to every http(s) link and QR code.                        |

## Exports (Node)

Every export accepts `RenderOptions` (except `productHref`) plus these asset options, and returns data. None of them writes to disk.

| Option              | Default              | Meaning                                                      |
| ------------------- | -------------------- | ------------------------------------------------------------ |
| `baseDir`           | `cwd`                | Relative image paths are read from here and cannot leave it. |
| `assets`            | none                 | In-memory files by the exact `src` string in your catalog.   |
| `allowRemote`       | `true`               | Set `false` to refuse `https://` downloads.                  |
| `fetchTimeoutMs`    | `15000`              | Per-download timeout.                                        |
| `maxAssetBytes`     | 10 MiB               | Larger files are refused.                                    |
| `fontFaces`         | none                 | Files, URLs, or data URIs that are read and embedded.        |
| `googleFonts`       | none                 | Downloaded from Google and embedded.                         |
| `googleFontSubsets` | `latin`, `latin-ext` | Subsets to embed.                                            |

| Function                              | Returns                                           |
| ------------------------------------- | ------------------------------------------------- |
| `exportSingleFileHtml(catalog, opts)` | `Promise<Result<string>>`                         |
| `exportStaticSite(catalog, opts)`     | `Promise<Result<{ files: { path, content }[] }>>` |
| `exportZip(catalog, opts)`            | `Promise<Result<Uint8Array>>`                     |
| `exportPdf(catalog, opts)`            | `Promise<Result<Uint8Array>>`                     |

`exportStaticSite` and `exportZip` also take `productPages` (a page per product) and `baseUrl` (`/catalog/` or a full `https://` prefix). `exportPdf` also takes `engine` (`auto`, `playwright`, `puppeteer`), `executablePath`, and `launchArgs`. Recipes are in [export recipes](export-recipes.md).

## Themes

| Export                      | Purpose                                                       |
| --------------------------- | ------------------------------------------------------------- |
| `builtInThemes`             | The presets: `classic`, `modern`, `earthy`, `bold`.           |
| `fontPairings`              | Heading and body stacks plus the Google Fonts each one needs. |
| `resolveTheme(...layers)`   | Returns a full `Theme` from merged layers.                    |
| `themeToCss(theme)`         | The CSS custom properties for a theme.                        |
| `checkThemeContrast(theme)` | Warnings for text pairs under WCAG AA (4.5:1).                |

See the [theming guide](theming.md).

## Localization

`localeLabels` holds the bundled translations and `labelsForLanguage(lang)` looks one up. The `es`, `fr`, `de`, and `ar` labels need a native speaker's review before you print them for customers.

## React

```tsx
import { CatalogPreview } from '@richardmcquiston01/create-printable-catalog/react';

<CatalogPreview catalog={catalog} options={options} onWarnings={setWarnings} />;
```

Memoize `catalog` and `options` so the frame only re-renders when they change. If the catalog cannot be rendered, the component shows a `role="alert"` message, or whatever `renderError(error)` returns.

## Command line

```bash
npx @richardmcquiston01/create-printable-catalog validate catalog.json
npx @richardmcquiston01/create-printable-catalog build catalog.json --html --site --zip --pdf --out dist-catalog
```

Run it with `--help` for every flag. Exit codes: `0` success, `1` the catalog or an output failed, `2` wrong usage.

## Stability

Anything exported from the three entry points is part of the public API and follows semver from 1.0.0. `templateHelpers` is marked experimental: its names and output may change in a minor release.
