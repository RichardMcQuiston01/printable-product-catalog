import type { CatalogError } from '../result.js';
import type {
  ChromeOptions,
  QrOptions,
  UtmParameters,
} from '../schema/types.js';

import { isValidColor } from './validate-theme.js';

function problem(code: string, path: string, message: string): CatalogError {
  return { code, path, message };
}

/** Returns the first problem with QR options, or undefined when they are fine. */
export function checkQrOptions(
  options: QrOptions | undefined
): CatalogError | undefined {
  if (options === undefined) return undefined;
  const { sizeMm, errorCorrection, dark, light } = options;
  if (
    sizeMm !== undefined &&
    !(typeof sizeMm === 'number' && sizeMm >= 10 && sizeMm <= 80)
  ) {
    return problem(
      'invalid-qr-options',
      'options.qr.sizeMm',
      '"options.qr.sizeMm" must be a number from 10 to 80 (millimetres).'
    );
  }
  if (
    errorCorrection !== undefined &&
    !['L', 'M', 'Q', 'H'].includes(errorCorrection)
  ) {
    return problem(
      'invalid-qr-options',
      'options.qr.errorCorrection',
      '"options.qr.errorCorrection" must be "L", "M", "Q", or "H".'
    );
  }
  for (const [name, value] of [
    ['dark', dark],
    ['light', light],
  ] as const) {
    if (value !== undefined && !isValidColor(value)) {
      return problem(
        'invalid-qr-options',
        `options.qr.${name}`,
        `"options.qr.${name}" must be a hex color like "#1f3a5f" or an rgb()/hsl() value.`
      );
    }
  }
  return undefined;
}

/** Returns the first problem with UTM parameters, or undefined when they are fine. */
export function checkUtm(
  utm: UtmParameters | undefined
): CatalogError | undefined {
  if (utm === undefined) return undefined;
  const entries = Object.entries(utm);
  if (entries.length === 0) {
    return problem(
      'invalid-utm',
      'options.utm',
      '"options.utm" needs at least one of: source, medium, campaign, term, content.'
    );
  }
  for (const [key, value] of entries) {
    if (!['source', 'medium', 'campaign', 'term', 'content'].includes(key)) {
      return problem(
        'invalid-utm',
        `options.utm.${key}`,
        `"options.utm.${key}" is not a UTM parameter. Use source, medium, campaign, term, or content.`
      );
    }
    if (
      typeof value !== 'string' ||
      value.trim() === '' ||
      value.length > 100
    ) {
      return problem(
        'invalid-utm',
        `options.utm.${key}`,
        `"options.utm.${key}" must be a non-empty string of at most 100 characters.`
      );
    }
  }
  return undefined;
}

const headerChoices = ['none', 'brand', 'catalog-title', 'section'];
const footerChoices = ['brand', 'catalog-title', 'none'];

/** Returns the first problem with chrome options, or undefined when they are fine. */
export function checkChromeOptions(
  chrome: ChromeOptions | undefined
): CatalogError | undefined {
  if (chrome === undefined) return undefined;
  const { header, footer, pageNumbers } = chrome;
  if (header !== undefined && !headerChoices.includes(header)) {
    return problem(
      'invalid-chrome-options',
      'options.chrome.header',
      `"options.chrome.header" must be one of: ${headerChoices.join(', ')}.`
    );
  }
  if (footer !== undefined && !footerChoices.includes(footer)) {
    return problem(
      'invalid-chrome-options',
      'options.chrome.footer',
      `"options.chrome.footer" must be one of: ${footerChoices.join(', ')}.`
    );
  }
  if (pageNumbers !== undefined && typeof pageNumbers !== 'boolean') {
    return problem(
      'invalid-chrome-options',
      'options.chrome.pageNumbers',
      '"options.chrome.pageNumbers" must be true or false.'
    );
  }
  return undefined;
}
