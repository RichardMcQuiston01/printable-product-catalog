# Writing a custom template

A template is a pure function from catalog data to the HTML for one page. Pass your own with `options.templates`; there is no global registry. A template with a built-in id replaces the built-in one for that call.

```ts
import {
  renderCatalogHtml,
  templateHelpers,
  type PageTemplate,
} from '@richardmcquiston01/create-printable-catalog';

const { escapeHtml, renderFeatures } = templateHelpers;

const spotlight: PageTemplate = {
  requires: 'product',
  outlineTitle: ({ product }) => product?.name,
  css: `
    .page--spotlight h2 { font-size: 30pt; color: var(--color-accent); }
  `,
  render({ product, labels, warn }) {
    if (product === undefined) return '';
    if (product.features.length === 0)
      warn(`"${product.name}" has no features.`);
    return `<h2>${escapeHtml(product.name)}</h2>${renderFeatures(product.features, labels)}`;
  },
};

renderCatalogHtml(catalog, {
  templates: { spotlight },
  // use it with { template: 'spotlight', productId: 'mug' } in `pages`, or
  // set `productTemplate: 'spotlight'` / `product.template` on the catalog.
});
```

## The contract

| Field          | Meaning                                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------------------------- |
| `render(ctx)`  | Returns the page body as an HTML string. Required.                                                               |
| `requires`     | `'product'` or `'products'`. The renderer returns an error if the page does not supply them, before `render`.    |
| `css`          | Extra CSS, added once per document when the template is used. It must not contain `</style` or `<!--`.           |
| `chrome`       | `false` hides the running header and footer on this page (cover and divider pages do this).                      |
| `section`      | `true` marks a section start. Its title fills the `section` header and groups later pages in the contents.       |
| `outlineTitle` | Title for the table of contents, or `undefined` to leave the page out. Default: `page.title`, else product name. |

`ctx` holds `catalog`, `page`, `theme`, `labels`, `pageNumber`, `section`, `outline`, `outlinePart` (contents pages only), `product`, `products`, `productHref`, `trackUrl`, `qrCode`, and `warn`.

## Rules

1. **Escape every string** you put in HTML with `escapeHtml`. Catalog data is untrusted.
2. **Use theme variables only** (`var(--color-primary)`, `--color-secondary`, `--color-accent`, `--color-background`, `--color-surface`, `--color-text`, `--color-muted-text`, `--color-on-primary`, `--font-heading`, `--font-body`). Never write literal colors or fonts, so themes keep working.
3. **Wrap links with `ctx.trackUrl`** and make QR codes with `ctx.qrCode`, so UTM tracking and QR safety rules apply.
4. **Give the page one heading**: `<h2>` (the cover uses `<h1>`), then `<h3>` below it. Use real lists and tables, and `alt` text on images.
5. **Scope CSS** to `.page--<your template id>`. The page is a fixed-size box with `overflow: hidden`, so keep content within it and check the PDF page count.
6. **Report problems with `ctx.warn`** instead of throwing. A thrown error fails the render with code `template-failed`.
7. Keep the function **pure**: no network, no files, no clock.

## Helpers (experimental)

`templateHelpers` exposes `escapeHtml`, `formatUrlForDisplay`, `renderImage`, `renderFeatures`, `renderCustomizations`, `renderPurchase`, `renderMeta`, and `renderDescription`. They produce the same markup as the built-in templates, and are experimental: they may change in any minor release.
