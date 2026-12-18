import type { Theme, ThemeOverrides } from '../schema/types.js';

export const defaultTheme: Theme = {
  palette: {
    primary: '#1f3a5f',
    secondary: '#4a6785',
    accent: '#c8963e',
    background: '#ffffff',
    surface: '#f4f6f9',
    text: '#1c2430',
    mutedText: '#566173',
    onPrimary: '#ffffff',
  },
  fonts: {
    heading: "Georgia, 'Times New Roman', serif",
    body: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  },
};

/** Merges overrides (later wins) over the default theme. */
export function resolveTheme(
  ...overrides: (ThemeOverrides | undefined)[]
): Theme {
  return overrides.reduce<Theme>(
    (theme, override) => ({
      palette: { ...theme.palette, ...override?.palette },
      fonts: { ...theme.fonts, ...override?.fonts },
    }),
    defaultTheme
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
