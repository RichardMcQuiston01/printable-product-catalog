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

The package is under active development and has no catalog features yet. See the [roadmap](ROADMAP.md) for what is planned. Your project owns and saves the catalog data; this package only formats and exports it.

The public API returns `Result` values that you check:

```ts
import { ok, type Result } from '@richardmcquiston01/create-printable-catalog';

const result: Result<number> = ok(42);
if (result.ok) console.log(result.value);
```

### Examples

Coming in a later phase.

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
