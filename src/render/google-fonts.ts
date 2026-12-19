import { err, ok, type CatalogError, type Result } from '../result.js';
import type { GoogleFontSpec } from '../schema/types.js';

const familyPattern = /^[A-Za-z0-9][A-Za-z0-9 ]{0,63}$/;
const defaultWeights = [400, 700];

function problem(path: string, message: string): CatalogError {
  return { code: 'invalid-google-font', path, message };
}

/** Checks the fields of one Google font request. */
export function checkGoogleFont(
  font: GoogleFontSpec,
  path: string
): CatalogError | undefined {
  if (typeof font?.family !== 'string' || !familyPattern.test(font.family)) {
    return problem(
      `${path}.family`,
      `"${path}.family" must be a Google Fonts family name of letters, digits, and spaces (for example "Playfair Display").`
    );
  }
  const weights = font.weights ?? defaultWeights;
  if (
    !Array.isArray(weights) ||
    weights.length === 0 ||
    weights.some(
      (weight) =>
        !Number.isInteger(weight) ||
        weight < 100 ||
        weight > 900 ||
        weight % 100 !== 0
    )
  ) {
    return problem(
      `${path}.weights`,
      `"${path}.weights" must be a non-empty list of 100, 200, ... 900.`
    );
  }
  return undefined;
}

/**
 * Builds the `css2` stylesheet URL for the given families. Axis tuples must be
 * sorted, so weights (and the italic flag) are ordered here.
 */
export function buildGoogleFontsUrl(
  fonts: readonly GoogleFontSpec[],
  pathPrefix = 'options.googleFonts'
): Result<string> {
  const params: string[] = [];
  for (const [index, font] of fonts.entries()) {
    const failure = checkGoogleFont(font, `${pathPrefix}[${index}]`);
    if (failure !== undefined) return err(failure);
    const weights = [...new Set(font.weights ?? defaultWeights)].sort(
      (a, b) => a - b
    );
    const family = font.family.replace(/ /g, '+');
    const axes =
      font.italic === true
        ? `ital,wght@${weights.map((w) => `0,${w}`).join(';')};${weights.map((w) => `1,${w}`).join(';')}`
        : `wght@${weights.join(';')}`;
    params.push(`family=${family}:${axes}`);
  }
  return ok(
    `https://fonts.googleapis.com/css2?${params.join('&')}&display=swap`
  );
}

/** `<link>` tags that load the fonts in the browser. Empty when no fonts are listed. */
export function googleFontsLinks(
  fonts: readonly GoogleFontSpec[],
  pathPrefix = 'options.googleFonts'
): Result<string> {
  if (fonts.length === 0) return ok('');
  const url = buildGoogleFontsUrl(fonts, pathPrefix);
  if (!url.ok) return url;
  return ok(
    `<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="${url.value.replace(/&/g, '&amp;')}">`
  );
}
