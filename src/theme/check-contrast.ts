import type { Theme } from '../schema/types.js';

import { contrastRatio, parseColor } from './contrast.js';

const minimumRatio = 4.5;

const pairs: readonly {
  foreground: keyof Theme['palette'];
  background: keyof Theme['palette'];
}[] = [
  { foreground: 'text', background: 'background' },
  { foreground: 'mutedText', background: 'background' },
  { foreground: 'mutedText', background: 'surface' },
  { foreground: 'primary', background: 'background' },
  { foreground: 'secondary', background: 'background' },
  { foreground: 'onPrimary', background: 'primary' },
];

/**
 * Warnings for theme color pairs that miss the WCAG AA text contrast of 4.5:1.
 * Colors that are not hex or rgb() are skipped because they cannot be measured.
 */
export function checkThemeContrast(theme: Theme): string[] {
  const warnings: string[] = [];
  for (const { foreground, background } of pairs) {
    const front = parseColor(theme.palette[foreground]);
    const back = parseColor(theme.palette[background]);
    if (front === undefined || back === undefined) continue;
    const ratio = contrastRatio(front, back);
    if (ratio < minimumRatio) {
      warnings.push(
        `Theme contrast: "${foreground}" on "${background}" is ${ratio.toFixed(2)}:1, below the 4.5:1 that WCAG AA asks for body text. Pick a darker "${foreground}" or a lighter "${background}".`
      );
    }
  }
  return warnings;
}
