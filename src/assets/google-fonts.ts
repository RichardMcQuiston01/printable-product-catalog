import { err, ok, type Result } from '../result.js';
import type { FontFaceSpec, GoogleFontSpec } from '../schema/types.js';
import { buildGoogleFontsUrl } from '../render/google-fonts.js';

export const defaultGoogleFontSubsets = ['latin', 'latin-ext'];

// Google serves woff2 files only to browsers it recognizes, so ask as one.
const browserUserAgent =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const fontHost = 'fonts.gstatic.com';
const maxCssBytes = 512 * 1024;

const blockPattern = /\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g;

function declaration(block: string, property: string): string | undefined {
  return new RegExp(`${property}\\s*:\\s*([^;]+);`, 'i')
    .exec(block)?.[1]
    ?.trim();
}

/**
 * Reads Google's stylesheet into font faces. Only woff2 files on
 * `fonts.gstatic.com` are accepted, so a hostile response cannot point the
 * download somewhere else.
 */
export function parseGoogleFontsCss(
  css: string,
  subsets: readonly string[]
): FontFaceSpec[] {
  const faces: FontFaceSpec[] = [];
  for (const match of css.matchAll(blockPattern)) {
    const [, subset, block] = match;
    if (subset === undefined || block === undefined) continue;
    if (!subsets.includes(subset)) continue;
    const family = declaration(block, 'font-family')?.replace(
      /^['"]|['"]$/g,
      ''
    );
    const url = /url\((https:\/\/[^)\s'"]+)\)/.exec(block)?.[1];
    if (family === undefined || url === undefined) continue;
    let host: string;
    try {
      host = new URL(url).hostname;
    } catch {
      continue;
    }
    if (host !== fontHost) continue;
    const style = declaration(block, 'font-style');
    const weight = declaration(block, 'font-weight');
    const unicodeRange = declaration(block, 'unicode-range');
    faces.push({
      family,
      src: url,
      ...(weight !== undefined && { weight }),
      ...(style === 'italic' || style === 'normal' || style === 'oblique'
        ? { style }
        : {}),
      ...(unicodeRange !== undefined && { unicodeRange }),
    });
  }
  return faces;
}

export interface GoogleFontDownloadOptions {
  subsets?: readonly string[];
  timeoutMs?: number;
}

/**
 * Looks up the font files Google serves for `fonts`, so they can be embedded.
 * Failures (offline, unknown family) return an error the caller can turn into
 * a warning and fall back to the theme's system fonts.
 */
export async function lookupGoogleFontFaces(
  fonts: readonly GoogleFontSpec[],
  options: GoogleFontDownloadOptions = {}
): Promise<Result<FontFaceSpec[]>> {
  const url = buildGoogleFontsUrl(fonts);
  if (!url.ok) return url;
  const subsets = options.subsets ?? defaultGoogleFontSubsets;
  try {
    const response = await fetch(url.value, {
      headers: { 'User-Agent': browserUserAgent },
      signal: AbortSignal.timeout(options.timeoutMs ?? 15_000),
    });
    if (!response.ok) {
      return err({
        code: 'google-fonts-failed',
        message: `Google Fonts answered ${response.status} for ${fonts.map((font) => font.family).join(', ')}. Check the family names and weights.`,
      });
    }
    const css = await response.text();
    if (css.length > maxCssBytes) {
      return err({
        code: 'google-fonts-failed',
        message:
          'The Google Fonts stylesheet was larger than expected; ignored.',
      });
    }
    const faces = parseGoogleFontsCss(css, subsets);
    if (faces.length === 0) {
      return err({
        code: 'google-fonts-failed',
        message: `Google Fonts returned no font files for subsets ${subsets.join(', ')}.`,
      });
    }
    return ok(faces);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return err({
      code: 'google-fonts-failed',
      message: `Could not reach Google Fonts: ${reason}`,
    });
  }
}
