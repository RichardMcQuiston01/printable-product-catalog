# @richardmcquiston01/create-printable-catalog

- Author: [Richard McQuiston](mailto:richard.mcquiston01@gmail.com)
- Website: https://richardmcquiston.com/

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/P1V529Z7ZP)

## Table of Contents

| [Overview](#overview) | [Getting Started](#getting-started) | [Buy Me a Coffee](#buy-me-a-coffee) | [License](#license) | [Copyright](#copyright) |

## Overview

NPM package for generating a printable product catalog. The package allows for configuring brand elements like color palette, font selection(s), and brand logo. Users can select from different templates for a given page, which lays out where text and image elements are placed. Once completed, the package allows for export into PDF and/or zipped HTML formats.

[Back to Top](#table-of-contents)

## Getting Started

### Prerequisites

- Node.js 20 or newer
- Optional, for PDF export only: [Playwright](https://playwright.dev/) or [Puppeteer](https://pptr.dev/)

### Installation

```bash
npm install @richardmcquiston01/create-printable-catalog
```

### Usage

The package is under active development; see the [roadmap](ROADMAP.md). Your project owns and saves the catalog data. This package formats it and returns HTML, a static site, a zip, or a PDF.

```ts
import { writeFileSync } from 'node:fs';
import { renderCatalogHtml } from '@richardmcquiston01/create-printable-catalog';

const result = renderCatalogHtml(
  {
    title: 'Spring Collection',
    brand: { name: 'Acme' },
    theme: { palette: { primary: '#23424a' } },
    products: [
      {
        id: 'mug',
        name: 'Stoneware Mug',
        description: 'A hefty 12 oz mug.',
        images: [{ src: 'https://example.com/mug.jpg', alt: 'A white mug' }],
        features: ['12 oz', 'Dishwasher safe'],
        customizations: [{ name: 'Glaze', choices: ['Sea glass', 'Oatmeal'] }],
        links: [{ label: 'Order', url: 'https://example.com/mug' }],
      },
    ],
  },
  { pageSize: 'letter' } // or 'a4'
);

if (result.ok) {
  writeFileSync('catalog.html', result.value); // you decide where to save it
  result.warnings.forEach((warning) => console.warn(warning));
} else {
  console.error(result.error.message, result.error.details);
}
```

Open the file in a browser and print it, or use "Save as PDF". Without a `pages` list the catalog is a cover, one page per product, and a contact page. Set `pages` to choose templates and their order, or pass your own through `options.templates` (see [custom templates](docs/custom-templates.md)).

### Templates, themes, and fonts

Built-in templates: `cover`, `product-hero`, `product-detail`, `product-grid`, `contact`, plus:

| Template                | Needs                  | Use it for                                                       |
| ----------------------- | ---------------------- | ---------------------------------------------------------------- |
| `section-divider`       | `title`, `subtitle?`   | A full-bleed page that opens a group of products.                |
| `feature-columns`       | `items` (up to 12)     | Two columns of headings and short text, such as "Why choose us". |
| `comparison-table`      | `productIds` (up to 5) | Price, category, features, and options side by side.             |
| `gallery`               | `productId`            | Large photos of one product (up to 6).                           |
| `customization-options` | `productId`            | Every option of one product as cards of choices.                 |
| `table-of-contents`     | nothing                | Titles with page links. Usually added for you (see below).       |

Choose a layout per page (`pages[].template`), per product (`product.template`), or for every product (`catalog.productTemplate`; default `product-hero`). `product.template` and `productTemplate` apply when `pages` is not set. See [`examples/template-showcase.json`](examples/template-showcase.json) for every page type.

**Table of contents and page chrome.** Set `tableOfContents: true` to add a contents page after the cover (more pages if the list is long). Entries link to each page and show page numbers; pages after a `section-divider` are indented, and `toc: false` on a page leaves it out. The `chrome` render option sets the running header (`'none'`, `'brand'`, `'catalog-title'`, `'section'`), footer (`'brand'`, `'catalog-title'`, `'none'`), and `pageNumbers`. Cover and divider pages never show them.

**Themes.** `theme: { preset: 'modern' }` picks a look: `classic` (default), `modern`, `earthy`, or `bold`. Then `fontPairing` sets fonts: `system-serif` and `system-sans` need nothing installed; `editorial`, `modern`, `warm`, and `literary` use Google Fonts. Your own `palette` and `fonts` apply last. All presets meet WCAG AA text contrast, and `checkThemeContrast(theme)` warns about custom colors that do not.

**Fonts.** Three ways, all safe to combine:

- `googleFonts: [{ family: 'Playfair Display', weights: [400, 700] }]` in `renderCatalogHtml` adds `<link>` tags (needs internet when the page opens). In the export functions the same option downloads the files from Google and embeds them (`googleFontSubsets` defaults to `latin` and `latin-ext`), so the output works offline and prints identically. If Google cannot be reached you get a warning and system fonts.
- `fontFaces: [{ family: 'Brand Sans', src: './fonts/brand.woff2' }]` embeds your own files.
- Selecting a Google `fontPairing` without loading its fonts adds a warning.

**Accessibility.** The HTML uses headings, lists, real tables with `scope`, `nav` for the contents, alt text, and hidden duplicates of running headers. `exportPdf` creates a tagged PDF with bookmarks (Playwright 1.42+ / Puppeteer 22+; older versions ignore the flags).

### Using it in your app

- Node scripts and servers: the main entry point (exports, PDF). See [integration guides](docs/integration.md) for a Node script, a Next.js route handler, and a Vite app.
- Browsers and Vite: `@richardmcquiston01/create-printable-catalog/browser` renders HTML with no Node dependencies, and `renderCatalogPreview` returns what you need for an iframe.
- React: `import { CatalogPreview } from '@richardmcquiston01/create-printable-catalog/react'` shows a live, sandboxed preview. React is an optional peer dependency.
- Command line: `npx @richardmcquiston01/create-printable-catalog build catalog.json --html --pdf` (see `--help`).
- Editors: `catalog.schema.json` gives autocomplete and typo checks for catalog files.

### Languages, direction, and prices

- `lang` sets `<html lang>`, picks bundled labels (`en`, `es`, `fr`, `de`, `ar`; please have a native speaker review them before printing), and sets `dir="rtl"` for right-to-left languages. Override either with `labels` and `dir`. Layout CSS uses logical properties, so pages mirror in RTL. Catalog text (names, descriptions) is yours to translate.
- `priceAmount` plus `currency` (on the product or the catalog) is formatted with `Intl.NumberFormat` for `options.locale` (default: `lang`). A `price` string you write always wins.

### Exporting

Every export returns data; you save it. All of them load images (and fonts) for you from data URIs, `https://` URLs, files under `baseDir`, or in-memory buffers you pass as `assets`.

```ts
import { writeFile } from 'node:fs/promises';
import {
  exportPdf,
  exportSingleFileHtml,
  exportStaticSite,
  exportZip,
} from '@richardmcquiston01/create-printable-catalog';

const options = {
  baseDir: './product-images', // relative image paths are read from here
  pageSize: 'a4' as const,
  fontFaces: [
    { family: 'Playfair Display', src: 'fonts/playfair.woff2', weight: '700' },
  ],
  theme: { fonts: { heading: "'Playfair Display', Georgia, serif" } },
};

// One self-contained file: images and fonts embedded.
const html = await exportSingleFileHtml(catalog, options);
if (html.ok) await writeFile('catalog.html', html.value);

// A folder to deploy: index.html, assets/, and products/<id>.html.
const site = await exportStaticSite(catalog, {
  ...options,
  productPages: true,
});
if (site.ok) {
  for (const file of site.value.files) {
    // write file.path under your output folder (create sub-folders as needed)
  }
}

// The same site as zip bytes.
const zip = await exportZip(catalog, { ...options, productPages: true });
if (zip.ok) await writeFile('catalog-site.zip', zip.value);

// PDF with clickable links (needs playwright or puppeteer in your project).
const pdf = await exportPdf(catalog, options);
if (pdf.ok) await writeFile('catalog.pdf', pdf.value);
```

Notes:

- Relative paths work from any folder. To host under a fixed address, pass `baseUrl: '/catalog/'` or a full `https://` URL to `exportStaticSite` or `exportZip`.
- An image that cannot be loaded keeps its original address and adds a warning instead of failing the export. Files over `maxAssetBytes` (10 MiB by default) are refused. Relative paths cannot leave `baseDir`.
- `exportPdf` loads Playwright or Puppeteer only when called. Install one yourself, for example `npm install playwright && npx playwright install chromium`. Inside some containers add `launchArgs: ['--no-sandbox']`.
- To try everything on the sample catalog, run `npm run example`. It writes to `examples/out/`.

### Links and QR codes

Add buying links to a product, and ask for a QR code on the ones that need it (useful on paper):

```ts
const catalog = {
  // ...
  link: {
    label: 'Browse online',
    url: 'https://acme.example/catalog',
    qr: true,
  },
  products: [
    {
      id: 'mug',
      name: 'Stoneware Mug',
      links: [
        { label: 'Order wholesale', url: 'https://acme.example/mug', qr: true },
        { label: 'Ask a question', url: 'mailto:sales@acme.example' },
      ],
      qrTarget: 'https://acme.example/order/mug', // adds a "Scan to order" code
    },
  ],
};

renderCatalogHtml(catalog, {
  utm: { source: 'catalog', medium: 'print', campaign: 'spring-2027' },
  qr: { sizeMm: 26, errorCorrection: 'Q' },
});
```

- Links are buttons on screen. In print they become underlined text with the web address underneath, so readers can type it.
- `catalog.link` appears on the cover and the contact page.
- `utm` adds `utm_*` parameters to http(s) links and to what the QR codes open. It never overwrites a value already in the URL, and the printed address stays clean.
- QR codes use your theme's primary color if it scans well (dark on a light background, at least 4:1 contrast). Otherwise they use your text color, then black. Codes always keep their quiet zone. Only full addresses (`https://`, `mailto:`, `tel:`) get a QR code; relative links are skipped with a warning.
- Need only a code? `generateQrSvg('https://acme.example', { errorCorrection: 'H', dark: '#1f3a5f' })` returns an SVG string.

`validateCatalog(data)` checks data without rendering. Both functions return a `Result`: check `ok`, then use `value`, or read `error` (with every problem in `details`). `warnings` lists problems that were fixed automatically, such as a missing image.

### Demo and documentation

- Live demo: once the **Demo** workflow has run, it is at https://richardmcquiston01.github.io/printable-product-catalog/ (source in [`demo/`](demo/README.md)).
- [API reference](docs/api.md), [theming guide](docs/theming.md), [custom templates](docs/custom-templates.md), [export recipes](docs/export-recipes.md), [integration guides](docs/integration.md), and [releasing](docs/releasing.md).

### Examples

See [`examples/sample-catalog.json`](examples/sample-catalog.json) for a complete catalog with four fictional products, three page layouts, and a custom theme, and [`examples/template-showcase.json`](examples/template-showcase.json) for every built-in page type with the `modern` theme and a table of contents.

### Development

```bash
npm install
npm run check   # format check, lint, typecheck, test, build
```

Optional visual regression (needs Playwright and Chromium): `npm run test:visual:update` saves page screenshots as local baselines, and `npm run test:visual` compares against them after a change. Baselines depend on your installed fonts, so they are not committed and CI does not run this.

[Back to Top](#table-of-contents)

## Buy Me a Coffee

If this app, code, or repository has helped you or someone you know, please consider donating. I appreciate any help to offset the costs of development and/or AI Credits.

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/P1V529Z7ZP)

[Back to Top](#table-of-contents)

## License

Apache 2

[Back to Top](#table-of-contents)

## Copyright

(c)2026 Richard McQuiston. All rights reserved.

[Back to Top](#table-of-contents)
