import { err, ok, type Result } from '../result.js';
import type {
  Catalog,
  FontFaceSpec,
  Labels,
  PageSize,
  PageSpec,
  PageTemplate,
  Product,
  QrOptions,
  Theme,
  ThemeOverrides,
  UtmParameters,
} from '../schema/types.js';
import { generateQrSvg } from '../qr/qr-svg.js';
import { builtInTemplates } from '../templates/built-in.js';
import { isScannablePair } from '../theme/contrast.js';
import { resolveTheme, themeToCss } from '../theme/theme.js';
import { escapeHtml } from '../utils/escape.js';
import { appendUtm } from '../utils/utm.js';
import {
  formatUrlForDisplay,
  isAbsoluteUrl,
  isSafeLinkUrl,
} from '../utils/url.js';
import { createIssues } from '../validate/issues.js';
import { validateCatalog } from '../validate/validate-catalog.js';
import { checkQrOptions, checkUtm } from '../validate/validate-options.js';
import { validateThemeOverrides } from '../validate/validate-theme.js';

import { fontFacesToCss } from './font-faces.js';
import { buildStyles } from './styles.js';

export interface RenderOptions {
  /** Defaults to `'letter'`. */
  pageSize?: PageSize;
  /** Value for `<html lang>`. Defaults to `'en'`. */
  lang?: string;
  /** Applied over the catalog's own theme. */
  theme?: ThemeOverrides;
  /** Custom templates by id; these may also replace built-in ids. */
  templates?: Record<string, PageTemplate>;
  /** Replaces built-in template text, for localization. */
  labels?: Partial<Labels>;
  /**
   * Fonts to embed with `@font-face`. `src` must already be a URL; reference
   * the family in `theme.fonts`. The export functions resolve files for you.
   */
  fontFaces?: FontFaceSpec[];
  /** Makes product names in the grid link to a page per product. */
  productHref?: (productId: string) => string | undefined;
  /** Size, error correction, and colors for QR codes. */
  qr?: QrOptions;
  /** Tracking parameters added to every http(s) link and QR code. */
  utm?: UtmParameters;
}

const defaultLabels: Labels = {
  features: 'Features',
  customizationOptions: 'Customization options',
  whereToBuy: 'Where to buy',
  sku: 'SKU',
  contact: 'Contact',
  page: 'Page',
  noImage: 'Image coming soon',
  scanToOrder: 'Scan to order',
  scanToView: 'Scan to view online',
};

const blackOnWhite = { dark: '#000000', light: '#ffffff' } as const;

/**
 * Picks QR colors that will scan. Your colors win if they pass the check;
 * otherwise (or for the theme defaults) the first scannable theme pair is used,
 * and black on white as a last resort.
 */
function resolveQrColors(
  theme: Theme,
  qr: QrOptions | undefined,
  warnings: string[]
): { dark: string; light: string } {
  const requested = qr?.dark !== undefined || qr?.light !== undefined;
  const { primary, text, background } = theme.palette;
  const candidates = requested
    ? [{ dark: qr?.dark ?? primary, light: qr?.light ?? background }]
    : [
        { dark: primary, light: background },
        { dark: text, light: background },
      ];
  const usable = candidates.find((pair) =>
    isScannablePair(pair.dark, pair.light)
  );
  if (usable !== undefined) return usable;
  warnings.push(
    requested
      ? `QR colors ${candidates[0]?.dark} on ${candidates[0]?.light} may not scan (the code must be clearly darker than its background, with contrast of at least 4:1, as hex or rgb() colors); using black on white.`
      : 'No theme color pair is dark-on-light enough for QR codes; using black on white. Set options.qr.dark and options.qr.light to override.'
  );
  return blackOnWhite;
}

function defaultPages(catalog: Catalog): PageSpec[] {
  return [
    { template: 'cover' },
    ...catalog.products.map((product) => ({
      template: 'product-hero',
      productId: product.id,
    })),
    { template: 'contact' },
  ];
}

/**
 * Validates `input` and renders it to one self-contained HTML document that
 * works on screen and in print preview. The result carries warnings for
 * recoverable problems; the caller decides where to save the HTML.
 */
export function renderCatalogHtml(
  input: unknown,
  options: RenderOptions = {}
): Result<string> {
  const validated = validateCatalog(input);
  if (!validated.ok) return validated;
  const catalog = validated.value;
  const warnings = [...validated.warnings];

  const themeIssues = createIssues();
  const optionTheme = validateThemeOverrides(
    options.theme,
    'options.theme',
    themeIssues
  );
  warnings.push(...themeIssues.warnings);
  if (themeIssues.errors.length > 0) {
    return err(
      {
        code: 'invalid-theme',
        message: themeIssues.errors.map((issue) => issue.message).join(' '),
        details: themeIssues.errors,
      },
      warnings
    );
  }

  const theme = resolveTheme(catalog.theme, optionTheme);
  const labels: Labels = { ...defaultLabels, ...options.labels };
  const templates: Record<string, PageTemplate> = {
    ...builtInTemplates,
    ...options.templates,
  };
  const productsById = new Map<string, Product>(
    catalog.products.map((product) => [product.id, product])
  );

  const optionProblem = checkQrOptions(options.qr) ?? checkUtm(options.utm);
  if (optionProblem !== undefined) return err(optionProblem, warnings);

  const trackUrl = (url: string): string => appendUtm(url, options.utm);
  const qrColors = resolveQrColors(theme, options.qr, warnings);
  const qrCode = (url: string, caption?: string): string => {
    if (!isAbsoluteUrl(url)) {
      warnings.push(
        `A QR code for "${url}" was skipped: a printed code needs a full address starting with https://, mailto:, or tel:.`
      );
      return '';
    }
    const svg = generateQrSvg(trackUrl(url), {
      errorCorrection: options.qr?.errorCorrection ?? 'M',
      sizeMm: options.qr?.sizeMm ?? 24,
      label: `QR code for ${formatUrlForDisplay(url)}`,
      ...qrColors,
    });
    if (!svg.ok) {
      warnings.push(svg.error.message);
      return '';
    }
    const figcaption =
      caption === undefined
        ? ''
        : `<figcaption>${escapeHtml(caption)}</figcaption>`;
    return `<figure class="qr">${svg.value}${figcaption}</figure>`;
  };

  const fontCss = fontFacesToCss(options.fontFaces ?? [], 'options.fontFaces');
  if (!fontCss.ok) return err(fontCss.error, warnings);

  const { productHref } = options;
  const safeProductHref =
    productHref === undefined
      ? undefined
      : (productId: string): string | undefined => {
          const href = productHref(productId);
          return href !== undefined && isSafeLinkUrl(href) ? href : undefined;
        };

  const pages = catalog.pages ?? defaultPages(catalog);
  const renderedPages: string[] = [];

  for (const [index, page] of pages.entries()) {
    const template = templates[page.template];
    const path = `pages[${index}]`;
    if (template === undefined) {
      return err(
        {
          code: 'unknown-template',
          path,
          message: `"${path}" uses template "${page.template}", which is not registered. Available: ${Object.keys(templates).join(', ')}.`,
        },
        warnings
      );
    }

    const product =
      page.productId === undefined
        ? undefined
        : productsById.get(page.productId);
    const products = (page.productIds ?? [])
      .map((id) => productsById.get(id))
      .filter((found): found is Product => found !== undefined);

    if (template.requires === 'product' && product === undefined) {
      return err(
        {
          code: 'missing-product',
          path,
          message: `"${path}" uses template "${page.template}", which needs a "productId".`,
        },
        warnings
      );
    }
    if (template.requires === 'products' && products.length === 0) {
      return err(
        {
          code: 'missing-products',
          path,
          message: `"${path}" uses template "${page.template}", which needs a non-empty "productIds" list.`,
        },
        warnings
      );
    }

    let body: string;
    try {
      body = template.render({
        catalog,
        page,
        theme,
        labels,
        products,
        trackUrl,
        qrCode,
        ...(product !== undefined && { product }),
        ...(safeProductHref !== undefined && { productHref: safeProductHref }),
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return err(
        {
          code: 'template-failed',
          path,
          message: `Template "${page.template}" threw while rendering "${path}": ${reason}`,
        },
        warnings
      );
    }

    const footer = `<footer class="page__footer"><span>${escapeHtml(catalog.brand.name)}</span><span>${escapeHtml(labels.page)} ${index + 1}</span></footer>`;
    renderedPages.push(
      `<section class="page page--${escapeHtml(page.template)}" data-page="${index + 1}">\n${body}\n${footer}\n</section>`
    );
  }

  const pageSize = options.pageSize ?? 'letter';
  const document = `<!doctype html>
<html lang="${escapeHtml(options.lang ?? 'en')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(catalog.title)}</title>
<style>
${themeToCss(theme)}
${fontCss.value === '' ? '' : `${fontCss.value}\n`}${buildStyles(pageSize)}
</style>
</head>
<body>
<main class="catalog catalog--${pageSize}">
${renderedPages.join('\n')}
</main>
</body>
</html>
`;
  return ok(document, [...new Set(warnings)]);
}
