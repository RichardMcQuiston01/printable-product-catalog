export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** Reads `#rgb`, `#rrggbb` (alpha ignored), and `rgb()` colors. Other formats return undefined. */
export function parseColor(value: string): Rgb | undefined {
  const text = value.trim();
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text)?.[1];
  if (hex !== undefined) {
    const full =
      hex.length <= 4
        ? [...hex.slice(0, 3)].map((digit) => digit + digit).join('')
        : hex.slice(0, 6);
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
    };
  }
  const channels =
    /^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*(?:[,/]\s*[\d.%]+\s*)?\)$/i.exec(
      text
    );
  if (channels !== null) {
    const [r, g, b] = [channels[1], channels[2], channels[3]].map(Number) as [
      number,
      number,
      number,
    ];
    if (r <= 255 && g <= 255 && b <= 255) return { r, g, b };
  }
  return undefined;
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function relativeLuminance({ r, g, b }: Rgb): number {
  const linear = (channel: number): number => {
    const scaled = channel / 255;
    return scaled <= 0.03928
      ? scaled / 12.92
      : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** WCAG contrast ratio, 1 to 21. */
export function contrastRatio(first: Rgb, second: Rgb): number {
  const [lighter, darker] = [
    relativeLuminance(first),
    relativeLuminance(second),
  ].sort((a, b) => b - a) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Whether dark modules on a light background will scan: dark must really be
 * darker (inverted codes fail on many scanners) with enough contrast.
 * Colors that cannot be parsed are treated as not safe.
 */
export function isScannablePair(dark: string, light: string): boolean {
  const darkRgb = parseColor(dark);
  const lightRgb = parseColor(light);
  if (darkRgb === undefined || lightRgb === undefined) return false;
  return (
    relativeLuminance(darkRgb) < relativeLuminance(lightRgb) &&
    contrastRatio(darkRgb, lightRgb) >= 4
  );
}
