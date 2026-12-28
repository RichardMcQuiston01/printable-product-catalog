import { err, ok, type Result } from '../result.js';
import type {
  ChromeOptions,
  FontFaceSpec,
  GoogleFontSpec,
  Labels,
  PageSize,
  PageTemplate,
  QrOptions,
  Theme,
  ThemeOverrides,
  UtmParameters,
} from '../schema/types.js';
import { generateQrSvg } from '../qr/qr-svg.js';
import { builtInTemplates } from '../templates/built-in.js';
import { isScannablePair } from '../theme/contrast.js';
import { checkThemeContrast } from '../theme/check-contrast.js';
import { fontPairings } from '../theme/presets.js';
import {
  resolveTheme,
  selectedFontPairing,
  themeToCss,
} from '../theme/theme.js';
import { escapeHtml } from '../utils/escape.js';
import { appendUtm } from '../utils/utm.js';
import {
  formatUrlForDisplay,
  isAbsoluteUrl,
  isSafeLinkUrl,
} from '../utils/url.js';
import { createIssues } from '../validate/issues.js';
import { validateCatalog } from '../validate/validate-catalog.js';
import {
  checkChromeOptions,
  checkQrOptions,
  checkUtm,
} from '../validate/validate-options.js';
import { validateThemeOverrides } from '../validate/validate-theme.js';

import { applyPriceFormatting } from './format-price.js';
import { directionForLanguage } from './direction.js';
import { labelsForLanguage, localeLabels } from './locale-labels.js';
import { renderChrome } from './chrome.js';
import { fontFacesToCss } from './font-faces.js';
import { googleFontsLinks } from './google-fonts.js';
import { planPages } from './plan-pages.js';
import { buildStyles } from './styles.js';

export interface RenderOptions {
  /** Defaults to `'letter'`. */
  pageSize?: PageSize;
  /** Value for `<html lang>`. Defaults to `'en'`. */
  lang?: string;
  /**
   * Text direction. Defaults to `'rtl'` for Arabic, Hebrew, Persian, and Urdu
   * (from `lang`), otherwise `'ltr'`.
   */
  dir?: 'ltr' | 'rtl';
  /** Locale for formatting `priceAmount`, such as `'de-DE'`. Defaults to `lang`. */
  locale?: string;
  /** Applied over the catalog's own theme. */
  theme?: ThemeOverrides;
  /** Custom templates by id; these may also replace built-in ids. */
  templates?: Record<string, PageTemplate>;
  /**
   * Replaces built-in template text. Without it, translations bundled for
   * `lang` (see `localeLabels`) are used, else English.
   */
  labels?: Partial<Labels>;
  /**
   * Fonts to embed with `@font-face`. `src` must already be a URL; reference
   * the family in `theme.fonts`. The export functions resolve files for you.
   */
  fontFaces?: FontFaceSpec[];
  /**
   * Google Fonts to load in the browser with `<link>` tags (needs internet
   * when the page is opened). The export functions embed them instead.
   */
  googleFonts?: GoogleFontSpec[];
  /** Running header and footer, and page numbers. */
  chrome?: ChromeOptions;
  /** Makes product names in the grid link to a page per product. */
  productHref?: (productId: string) => string | undefined;
  /** Size, error correction, and colors for QR codes. */
  qr?: QrOptions;
  /** Tracking parameters added to every http(s) link and QR code. */
  utm?: UtmParameters;
}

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
  const warnings = [...validated.warnings];

  const lang = options.lang ?? 'en';
  if (options.dir !== undefined && !['ltr', 'rtl'].includes(options.dir)) {
    return err(
      {
        code: 'invalid-dir',
        path: 'options.dir',
        message: `"options.dir" must be "ltr" or "rtl" but was "${String(options.dir)}".`,
      },
      warnings
    );
  }
  if (
    options.pageSize !== undefined &&
    !['letter', 'a4'].includes(options.pageSize)
  ) {
    return err(
      {
        code: 'invalid-page-size',
        path: 'options.pageSize',
        message: `"options.pageSize" must be "letter" or "a4" but was "${String(options.pageSize)}".`,
      },
      warnings
    );
  }
  const direction = options.dir ?? directionForLanguage(lang);
  const catalog = applyPriceFormatting(
    validated.value,
    options.locale ?? lang,
    warnings
  );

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
  const labels: Labels = {
    ...localeLabels['en'],
    ...labelsForLanguage(lang),
    ...options.labels,
  } as Labels;
  const templates: Record<string, PageTemplate> = {
    ...builtInTemplates,
    ...options.templates,
  };

  const optionProblem =
    checkQrOptions(options.qr) ??
    checkUtm(options.utm) ??
    checkChromeOptions(options.chrome);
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

  warnings.push(...checkThemeContrast(theme));
  const pairing = selectedFontPairing(catalog.theme, optionTheme);
  if (pairing !== undefined) {
    const needed = fontPairings[pairing].googleFonts.map((f) => f.family);
    const loaded = new Set(
      [...(options.googleFonts ?? []), ...(options.fontFaces ?? [])].map(
        (font) => font.family.trim().toLowerCase()
      )
    );
    const missing = needed.filter((name) => !loaded.has(name.toLowerCase()));
    if (missing.length > 0) {
      warnings.push(
        `Font pairing "${pairing}" uses ${missing.join(' and ')} (not loaded), so system fonts are shown instead. Pass them in "googleFonts" (or "fontFaces").`
      );
    }
  }
  const fontLinks = googleFontsLinks(options.googleFonts ?? []);
  if (!fontLinks.ok) return err(fontLinks.error, warnings);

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

  const plan = planPages(catalog, templates, labels);
  if (!plan.ok) return err(plan.error, warnings);
  const renderedPages: string[] = [];
  const usedCss = new Map<string, string>();

  for (const planned of plan.value.pages) {
    const { spec, template, path, pageNumber } = planned;
    if (template.css !== undefined && !usedCss.has(spec.template)) {
      if (/<\/style|<!--/i.test(template.css)) {
        return err(
          {
            code: 'invalid-template-css',
            path,
            message: `The "css" of template "${spec.template}" must not contain "</style" or "<!--".`,
          },
          warnings
        );
      }
      usedCss.set(spec.template, template.css.trim());
    }

    let body: string;
    try {
      body = template.render({
        catalog,
        page: spec,
        theme,
        labels,
        pageNumber,
        outline: plan.value.outline,
        products: planned.products,
        trackUrl,
        qrCode,
        warn: (message) => warnings.push(message),
        ...(planned.section !== undefined && { section: planned.section }),
        ...(planned.outlinePart !== undefined && {
          outlinePart: planned.outlinePart,
        }),
        ...(planned.product !== undefined && { product: planned.product }),
        ...(safeProductHref !== undefined && { productHref: safeProductHref }),
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return err(
        {
          code: 'template-failed',
          path,
          message: `Template "${spec.template}" threw while rendering "${path}": ${reason}`,
        },
        warnings
      );
    }

    const { header, footer } =
      template.chrome === false
        ? { header: '', footer: '' }
        : renderChrome({
            chrome: options.chrome,
            catalog,
            labels,
            pageNumber,
            section: planned.section,
          });
    renderedPages.push(
      `<section class="page page--${escapeHtml(spec.template)}" id="page-${pageNumber}" data-page="${pageNumber}">\n${header}${body}\n${footer}\n</section>`
    );
  }

  const pageSize = options.pageSize ?? 'letter';
  const document = `<!doctype html>
<html lang="${escapeHtml(lang)}" dir="${direction}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(catalog.title)}</title>
${fontLinks.value === '' ? '' : `${fontLinks.value}\n`}<style>
${themeToCss(theme)}
${fontCss.value === '' ? '' : `${fontCss.value}\n`}${buildStyles(pageSize)}${usedCss.size === 0 ? '' : `\n${[...usedCss.values()].join('\n')}`}\n</style>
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
