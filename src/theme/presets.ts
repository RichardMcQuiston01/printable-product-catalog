import type {
  FontPairingName,
  GoogleFontSpec,
  Theme,
  ThemePresetName,
} from '../schema/types.js';

export interface FontPairing {
  label: string;
  /** CSS `font-family` stack for headings, ending in generic fallbacks. */
  heading: string;
  /** CSS `font-family` stack for body text. */
  body: string;
  /** Families to load. Empty for pairings that use only system fonts. */
  googleFonts: GoogleFontSpec[];
}

const systemSans =
  "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const systemSerif = "Georgia, 'Times New Roman', serif";

/**
 * Ready-to-use font combinations. The two `system-*` pairings need nothing
 * installed. The others fall back to system fonts until you load their
 * `googleFonts` (pass them as the `googleFonts` option) or embed your own files.
 */
export const fontPairings: Readonly<Record<FontPairingName, FontPairing>> = {
  'system-serif': {
    label: 'System serif headings, sans-serif body',
    heading: systemSerif,
    body: systemSans,
    googleFonts: [],
  },
  'system-sans': {
    label: 'System sans-serif throughout',
    heading: systemSans,
    body: systemSans,
    googleFonts: [],
  },
  editorial: {
    label: 'Playfair Display headings, Source Sans 3 body',
    heading: `'Playfair Display', ${systemSerif}`,
    body: `'Source Sans 3', ${systemSans}`,
    googleFonts: [
      { family: 'Playfair Display', weights: [400, 700] },
      { family: 'Source Sans 3', weights: [400, 600, 700] },
    ],
  },
  modern: {
    label: 'Poppins headings, Inter body',
    heading: `'Poppins', ${systemSans}`,
    body: `'Inter', ${systemSans}`,
    googleFonts: [
      { family: 'Poppins', weights: [500, 700] },
      { family: 'Inter', weights: [400, 600] },
    ],
  },
  warm: {
    label: 'Merriweather headings, Open Sans body',
    heading: `'Merriweather', ${systemSerif}`,
    body: `'Open Sans', ${systemSans}`,
    googleFonts: [
      { family: 'Merriweather', weights: [400, 700] },
      { family: 'Open Sans', weights: [400, 600, 700] },
    ],
  },
  literary: {
    label: 'Lora headings, Lato body',
    heading: `'Lora', ${systemSerif}`,
    body: `'Lato', ${systemSans}`,
    googleFonts: [
      { family: 'Lora', weights: [400, 700] },
      { family: 'Lato', weights: [400, 700] },
    ],
  },
};

/**
 * Built-in looks. Every palette passes WCAG AA contrast for body text, muted
 * text, headings, and text on the primary color (checked by the tests).
 */
export const builtInThemes: Readonly<Record<ThemePresetName, Theme>> = {
  classic: {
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
      heading: fontPairings['system-serif'].heading,
      body: fontPairings['system-serif'].body,
    },
  },
  modern: {
    palette: {
      primary: '#0f4c5c',
      secondary: '#33606c',
      accent: '#e36414',
      background: '#ffffff',
      surface: '#f1f5f7',
      text: '#14232b',
      mutedText: '#4f6169',
      onPrimary: '#ffffff',
    },
    fonts: {
      heading: fontPairings['system-sans'].heading,
      body: fontPairings['system-sans'].body,
    },
  },
  earthy: {
    palette: {
      primary: '#3d5a40',
      secondary: '#5b6f47',
      accent: '#b5651d',
      background: '#fffdf8',
      surface: '#f3efe4',
      text: '#2a2a22',
      mutedText: '#5b5a4c',
      onPrimary: '#ffffff',
    },
    fonts: {
      heading: fontPairings['system-serif'].heading,
      body: fontPairings['system-serif'].body,
    },
  },
  bold: {
    palette: {
      primary: '#1a1a1a',
      secondary: '#444444',
      accent: '#e63946',
      background: '#ffffff',
      surface: '#f2f2f2',
      text: '#111111',
      mutedText: '#555555',
      onPrimary: '#ffffff',
    },
    fonts: {
      heading: fontPairings['system-sans'].heading,
      body: fontPairings['system-sans'].body,
    },
  },
};
