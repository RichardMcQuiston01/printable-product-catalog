import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';

import { generateQrSvg } from '../src/index.js';

/** Rebuilds the pixels an SVG draws, so tests can scan what was actually written. */
function rasterize(
  svg: string,
  scale: number
): { data: Uint8ClampedArray; size: number } {
  const total = Number(/viewBox="0 0 (\d+) \d+"/.exec(svg)?.[1]);
  const path = /<path[^>]* d="([^"]*)"/.exec(svg)?.[1] ?? '';
  const size = total * scale;
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  for (const [, x, y, length] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
    for (let row = 0; row < scale; row += 1) {
      for (
        let column = Number(x) * scale;
        column < (Number(x) + Number(length)) * scale;
        column += 1
      ) {
        const offset = ((Number(y) * scale + row) * size + column) * 4;
        data.set([0, 0, 0, 255], offset);
      }
    }
  }
  return { data, size };
}

function decode(svg: string): string | undefined {
  const { data, size } = rasterize(svg, 6);
  return jsQR(data, size, size)?.data;
}

describe('generateQrSvg', () => {
  it('encodes the text so a scanner can read it back', () => {
    const text =
      'https://northwind.example/wholesale/harbor-mug?utm_source=catalog&utm_medium=print';
    const result = generateQrSvg(text);
    expect(result.ok).toBe(true);
    if (result.ok) expect(decode(result.value)).toBe(text);
  });

  it('round-trips non-ASCII text at every error-correction level', () => {
    for (const errorCorrection of ['L', 'M', 'Q', 'H'] as const) {
      const result = generateQrSvg('https://example.com/café', {
        errorCorrection,
      });
      expect(result.ok && decode(result.value)).toBe(
        'https://example.com/café'
      );
    }
  });

  it('keeps a 4-module quiet zone on every side', () => {
    const result = generateQrSvg('hello');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const total = Number(/viewBox="0 0 (\d+)/.exec(result.value)?.[1]);
    const starts = [...result.value.matchAll(/M(\d+) (\d+)h(\d+)/g)].map(
      (match) => ({
        x: Number(match[1]),
        y: Number(match[2]),
        end: Number(match[1]) + Number(match[3]),
      })
    );
    expect(Math.min(...starts.map((run) => run.x))).toBe(4);
    expect(Math.min(...starts.map((run) => run.y))).toBe(4);
    expect(Math.max(...starts.map((run) => run.end))).toBe(total - 4);
    expect(Math.max(...starts.map((run) => run.y)) + 1).toBe(total - 4);
  });

  it('higher error correction makes a denser code', () => {
    const size = (level: 'L' | 'H'): number => {
      const result = generateQrSvg('https://example.com/some/longer/path', {
        errorCorrection: level,
      });
      return result.ok
        ? Number(/viewBox="0 0 (\d+)/.exec(result.value)?.[1])
        : 0;
    };
    expect(size('H')).toBeGreaterThan(size('L'));
  });

  it('applies colors, printed size, and an escaped label', () => {
    const result = generateQrSvg('x', {
      dark: '#1f3a5f',
      light: '#fafafa',
      sizeMm: 30,
      label: 'Code for "<b>"',
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toContain('fill="#1f3a5f"');
    expect(result.value).toContain('fill="#fafafa"');
    expect(result.value).toContain('width="30mm"');
    expect(result.value).toContain('Code for &quot;&lt;b&gt;&quot;');
    expect(result.value).not.toContain('<b>');
  });

  it('reports empty and oversized input', () => {
    const empty = generateQrSvg('');
    expect(!empty.ok && empty.error.code).toBe('qr-empty');
    const tooLong = generateQrSvg('x'.repeat(5000));
    expect(!tooLong.ok && tooLong.error.code).toBe('qr-too-long');
  });
});
