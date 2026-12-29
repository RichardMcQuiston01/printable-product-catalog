# Theming guide

A theme is a color palette plus two font stacks. Templates never hard-code either; they read CSS custom properties, so one change restyles every page.

## Pick a preset

```ts
const result = renderCatalogHtml(catalog, {
  theme: { preset: 'earthy', fontPairing: 'warm' },
});
```

Presets: `classic` (default), `modern`, `earthy`, `bold`. All of them meet WCAG AA text contrast. In a catalog file, put the same object under `theme`.

## Choose fonts

`fontPairing` sets heading and body fonts:

| Pairing                                   | Needs                 |
| ----------------------------------------- | --------------------- |
| `system-serif`                            | Nothing installed.    |
| `system-sans`                             | Nothing installed.    |
| `editorial`, `modern`, `warm`, `literary` | Google Fonts (below). |

A pairing that uses web fonts falls back to system fonts, with a warning, until you load them:

```ts
import { fontPairings } from '@richardmcquiston01/create-printable-catalog';

const googleFonts = fontPairings.warm.googleFonts;
// renderCatalogHtml: adds <link> tags (the viewer needs internet).
// exportSingleFileHtml / exportPdf / exportStaticSite: downloads and embeds them.
```

To use your own files, pass `fontFaces: [{ family: 'Brand Sans', src: 'fonts/brand.woff2' }]` to an export function and reference the family in `theme.fonts`.

## Override single values

```ts
{
  theme: {
    preset: 'modern',
    palette: { primary: '#7a1f3d', accent: '#c8963e' },
    fonts: { heading: "'Brand Sans', Georgia, serif" },
  },
}
```

Palette keys: `primary`, `secondary`, `accent`, `background`, `surface`, `text`, `mutedText`, `onPrimary` (the text color used on `primary`). Colors must be hex, `rgb()`, or `hsl()`. Colors and font stacks are validated before they reach the CSS. A bad value makes the render return an `invalid-theme` error that names the field, so nothing unsafe reaches the page.

## Check contrast

```ts
import {
  checkThemeContrast,
  resolveTheme,
} from '@richardmcquiston01/create-printable-catalog';

const warnings = checkThemeContrast(
  resolveTheme({ preset: 'modern' }, myOverrides)
);
```

It warns about pairs under 4.5:1. Colors that are not hex or `rgb()` cannot be measured and are skipped.

## QR codes

QR colors come from the theme when they scan, otherwise black on white. Pass `qr: { dark, light }` to choose; a pair that is under 4:1 contrast, or light on dark, is replaced with black on white and a warning.

## Logo

`brand.logo` is an image reference (`src`, `alt`). It appears on the cover.

## Right-to-left languages

Set `lang: 'ar'` (or `he`, `fa`, `ur`) and the pages mirror automatically. Theme and layout rules use logical properties, so no extra work is needed.
