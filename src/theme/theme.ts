import type {
  FontPairingName,
  Theme,
  ThemeOverrides,
} from '../schema/types.js';

import { builtInThemes, fontPairings } from './presets.js';

export const defaultTheme: Theme = builtInThemes.classic;

/**
 * Merges theme layers over the default theme; later layers win. Inside a
 * layer, `preset` applies first, then `fontPairing`, then `palette` and `fonts`.
 */
export function resolveTheme(...layers: (ThemeOverrides | undefined)[]): Theme {
  return layers.reduce<Theme>((theme, layer) => {
    if (layer === undefined) return theme;
    const preset =
      layer.preset === undefined ? undefined : builtInThemes[layer.preset];
    const pairing =
      layer.fontPairing === undefined
        ? undefined
        : fontPairings[layer.fontPairing];
    return {
      palette: { ...theme.palette, ...preset?.palette, ...layer.palette },
      fonts: {
        ...theme.fonts,
        ...preset?.fonts,
        ...(pairing && { heading: pairing.heading, body: pairing.body }),
        ...layer.fonts,
      },
    };
  }, builtInThemes.classic);
}

/** The font pairing chosen by the last layer that names one. */
export function selectedFontPairing(
  ...layers: (ThemeOverrides | undefined)[]
): FontPairingName | undefined {
  return layers.reduce<FontPairingName | undefined>(
    (chosen, layer) => layer?.fontPairing ?? chosen,
    undefined
  );
}

const kebabCase = (name: string): string =>
  name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/**
 * Emits theme values as CSS custom properties. Templates use only these
 * variables, never literal colors or fonts. Values must already be validated.
 */
export function themeToCss(theme: Theme): string {
  const colorLines = Object.entries(theme.palette).map(
    ([name, value]) => `  --color-${kebabCase(name)}: ${value};`
  );
  const fontLines = Object.entries(theme.fonts).map(
    ([name, value]) => `  --font-${kebabCase(name)}: ${value};`
  );
  return `:root {\n${[...colorLines, ...fontLines].join('\n')}\n}`;
}
