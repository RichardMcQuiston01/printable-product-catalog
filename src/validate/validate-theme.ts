import type { ThemeOverrides } from '../schema/types.js';

import { builtInThemes, fontPairings } from '../theme/presets.js';

import { addError, addWarning, isJsonObject, type Issues } from './issues.js';

/** True for hex colors and rgb()/hsl() values, the only forms allowed in CSS and SVG output. */
export function isValidColor(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    (hexColor.test(value.trim()) || functionalColor.test(value.trim()))
  );
}

const paletteKeys = [
  'primary',
  'secondary',
  'accent',
  'background',
  'surface',
  'text',
  'mutedText',
  'onPrimary',
] as const;
const fontKeys = ['heading', 'body'] as const;

export const hexColor = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
export const functionalColor = /^(?:rgb|hsl)a?\([0-9.,%\s/a-z-]+\)$/i;
// Letters, digits, spaces, commas, quotes and hyphens only, so a font stack
// can never close a CSS rule or inject markup.
const fontStack = /^[\w\s,'"-]+$/;

/** Validates theme overrides; unsafe values are errors, unknown keys warnings. */
export function validateThemeOverrides(
  value: unknown,
  path: string,
  issues: Issues
): ThemeOverrides | undefined {
  if (value === undefined || value === null) return undefined;
  if (!isJsonObject(value)) {
    addError(issues, 'invalid-type', path, `"${path}" must be an object.`);
    return undefined;
  }

  const overrides: ThemeOverrides = {};

  const preset = value['preset'];
  if (preset !== undefined) {
    if (typeof preset === 'string' && preset in builtInThemes) {
      overrides.preset = preset as keyof typeof builtInThemes;
    } else {
      addError(
        issues,
        'invalid-preset',
        `${path}.preset`,
        `"${path}.preset" must be one of: ${Object.keys(builtInThemes).join(', ')}.`
      );
    }
  }
  const pairing = value['fontPairing'];
  if (pairing !== undefined) {
    if (typeof pairing === 'string' && pairing in fontPairings) {
      overrides.fontPairing = pairing as keyof typeof fontPairings;
    } else {
      addError(
        issues,
        'invalid-font-pairing',
        `${path}.fontPairing`,
        `"${path}.fontPairing" must be one of: ${Object.keys(fontPairings).join(', ')}.`
      );
    }
  }

  if (value['palette'] !== undefined) {
    const palette = value['palette'];
    if (!isJsonObject(palette)) {
      addError(
        issues,
        'invalid-type',
        `${path}.palette`,
        `"${path}.palette" must be an object.`
      );
    } else {
      const accepted: Record<string, string> = {};
      for (const [key, color] of Object.entries(palette)) {
        const colorPath = `${path}.palette.${key}`;
        if (!(paletteKeys as readonly string[]).includes(key)) {
          addWarning(
            issues,
            colorPath,
            `unknown palette key ignored. Use one of: ${paletteKeys.join(', ')}.`
          );
        } else if (
          typeof color !== 'string' ||
          !(hexColor.test(color.trim()) || functionalColor.test(color.trim()))
        ) {
          addError(
            issues,
            'invalid-color',
            colorPath,
            `"${colorPath}" must be a hex color like "#1f3a5f" or an rgb()/hsl() value.`
          );
        } else {
          accepted[key] = color.trim();
        }
      }
      overrides.palette = accepted;
    }
  }

  if (value['fonts'] !== undefined) {
    const fonts = value['fonts'];
    if (!isJsonObject(fonts)) {
      addError(
        issues,
        'invalid-type',
        `${path}.fonts`,
        `"${path}.fonts" must be an object.`
      );
    } else {
      const accepted: Record<string, string> = {};
      for (const [key, stack] of Object.entries(fonts)) {
        const fontPath = `${path}.fonts.${key}`;
        if (!(fontKeys as readonly string[]).includes(key)) {
          addWarning(
            issues,
            fontPath,
            `unknown font key ignored. Use one of: ${fontKeys.join(', ')}.`
          );
        } else if (typeof stack !== 'string' || !fontStack.test(stack.trim())) {
          addError(
            issues,
            'invalid-font',
            fontPath,
            `"${fontPath}" must be a CSS font-family list such as "Georgia, serif" (letters, digits, spaces, commas, quotes, hyphens).`
          );
        } else {
          accepted[key] = stack.trim();
        }
      }
      overrides.fonts = accepted;
    }
  }

  return overrides;
}
