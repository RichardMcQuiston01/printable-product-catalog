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

The package is under active development; see the [roadmap](ROADMAP.md). Your project owns and saves the catalog data. This package formats it and returns HTML (PDF and zip export are planned).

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

Open the file in a browser and print it, or use "Save as PDF". Without a `pages` list the catalog is a cover, one page per product, and a contact page. Set `pages` to choose templates (`cover`, `product-hero`, `product-detail`, `product-grid`, `contact`) and their order, or pass your own through `options.templates`.

`validateCatalog(data)` checks data without rendering. Both functions return a `Result`: check `ok`, then use `value`, or read `error` (with every problem in `details`). `warnings` lists problems that were fixed automatically, such as a missing image.

### Examples

See [`examples/sample-catalog.json`](examples/sample-catalog.json) for a complete catalog with four fictional products, three page layouts, and a custom theme.

### Development

```bash
npm install
npm run check   # format check, lint, typecheck, test, build
```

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
