import { err, ok, type CatalogError, type Result } from '../result.js';
import type { FontFaceSpec } from '../schema/types.js';

const familyPattern = /^[\w\s-]{1,64}$/;
const weightPattern = /^(?:normal|bold|[1-9]00(?: [1-9]00)?)$/;
const fontMimeToFormat: Readonly<Record<string, string>> = {
  'font/woff2': 'woff2',
  'font/woff': 'woff',
  'font/ttf': 'truetype',
  'font/otf': 'opentype',
};
const extensionToFormat: Readonly<Record<string, string>> = {
  woff2: 'woff2',
  woff: 'woff',
  ttf: 'truetype',
  otf: 'opentype',
};
const unicodeRangePattern =
  /^U\+[0-9A-Fa-f?]{1,6}(?:-[0-9A-Fa-f]{1,6})?(?:\s*,\s*U\+[0-9A-Fa-f?]{1,6}(?:-[0-9A-Fa-f]{1,6})?)*$/;
const safeFontDataUri =
  /^data:font\/(?:woff2|woff|ttf|otf);base64,[A-Za-z0-9+/=]+$/;
// No quotes, backslashes, parentheses, whitespace or angle brackets, so the
// URL cannot end its CSS string or the <style> element.
const cssSafeUrl = /^[^"'\\()\s<>]+$/;

function problem(path: string, message: string): CatalogError {
  return { code: 'invalid-font-face', path, message };
}

/** Checks everything about a font face except where `src` points. */
export function checkFontFaceFields(
  face: FontFaceSpec,
  path: string
): CatalogError | undefined {
  if (
    typeof face.family !== 'string' ||
    !familyPattern.test(face.family.trim())
  ) {
    return problem(
      `${path}.family`,
      `"${path}.family" must be 1-64 letters, digits, spaces, "_" or "-" (for example "Playfair Display").`
    );
  }
  if (face.weight !== undefined && !weightPattern.test(face.weight)) {
    return problem(
      `${path}.weight`,
      `"${path}.weight" must be "normal", "bold", "100"-"900", or a range like "100 900".`
    );
  }
  if (
    face.style !== undefined &&
    !['normal', 'italic', 'oblique'].includes(face.style)
  ) {
    return problem(
      `${path}.style`,
      `"${path}.style" must be "normal", "italic", or "oblique".`
    );
  }
  if (
    face.unicodeRange !== undefined &&
    (typeof face.unicodeRange !== 'string' ||
      !unicodeRangePattern.test(face.unicodeRange.trim()))
  ) {
    return problem(
      `${path}.unicodeRange`,
      `"${path}.unicodeRange" must look like "U+0000-00FF, U+0131" (code points only).`
    );
  }
  return undefined;
}

function formatFor(url: string): string | undefined {
  const dataMime = /^data:([^;,]+)/.exec(url)?.[1];
  if (dataMime !== undefined) return fontMimeToFormat[dataMime];
  const extension = /\.([a-z0-9]+)(?:[?#].*)?$/i.exec(url)?.[1]?.toLowerCase();
  return extension === undefined ? undefined : extensionToFormat[extension];
}

/** Builds `@font-face` rules from validated faces. */
export function fontFacesToCss(
  faces: readonly FontFaceSpec[],
  pathPrefix: string
): Result<string> {
  const rules: string[] = [];
  for (const [index, face] of faces.entries()) {
    const path = `${pathPrefix}[${index}]`;
    const fieldError = checkFontFaceFields(face, path);
    if (fieldError !== undefined) return err(fieldError);

    const url = typeof face.src === 'string' ? face.src.trim() : '';
    const urlAllowed = /^data:/i.test(url)
      ? safeFontDataUri.test(url)
      : /^https?:\/\//i.test(url) || !/^[a-z][a-z0-9+.-]*:/i.test(url);
    if (url === '' || !urlAllowed || !cssSafeUrl.test(url)) {
      return err(
        problem(
          `${path}.src`,
          `"${path}.src" must be an http(s) URL, a relative path, or a base64 data:font/(woff2|woff|ttf|otf) URI with no quotes or spaces.`
        )
      );
    }

    const format = formatFor(url);
    const declarations = [
      `font-family: "${face.family.trim()}"`,
      `src: url("${url}")${format === undefined ? '' : ` format("${format}")`}`,
      `font-weight: ${face.weight ?? 'normal'}`,
      `font-style: ${face.style ?? 'normal'}`,
      'font-display: swap',
      ...(face.unicodeRange === undefined
        ? []
        : [`unicode-range: ${face.unicodeRange.trim()}`]),
    ];
    rules.push(`@font-face { ${declarations.join('; ')}; }`);
  }
  return ok(rules.join('\n'));
}
