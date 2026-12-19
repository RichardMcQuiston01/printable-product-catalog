import { describe, expect, it } from 'vitest';

import {
  contrastRatio,
  isScannablePair,
  parseColor,
} from '../src/theme/contrast.js';
import { appendUtm } from '../src/utils/utm.js';
import { formatUrlForDisplay, isAbsoluteUrl } from '../src/utils/url.js';

describe('appendUtm', () => {
  const utm = { source: 'catalog', medium: 'print', campaign: 'spring 2027' };

  it('adds encoded parameters to http(s) URLs and keeps the rest of the URL', () => {
    expect(appendUtm('https://example.com/p?x=1#top', utm)).toBe(
      'https://example.com/p?x=1&utm_source=catalog&utm_medium=print&utm_campaign=spring+2027#top'
    );
  });

  it('never overwrites an existing utm value', () => {
    expect(appendUtm('https://example.com/?utm_source=email', utm)).toContain(
      'utm_source=email&'
    );
    expect(
      appendUtm('https://example.com/?utm_source=email', utm)
    ).not.toContain('utm_source=catalog');
  });

  it('leaves mailto, tel, relative, and missing-utm cases alone', () => {
    expect(appendUtm('mailto:a@b.example', utm)).toBe('mailto:a@b.example');
    expect(appendUtm('tel:+15550100', utm)).toBe('tel:+15550100');
    expect(appendUtm('/products/mug', utm)).toBe('/products/mug');
    expect(appendUtm('https://example.com/', undefined)).toBe(
      'https://example.com/'
    );
  });
});

describe('url helpers', () => {
  it('formats URLs for print', () => {
    expect(formatUrlForDisplay('https://example.com/shop/')).toBe(
      'example.com/shop'
    );
    expect(formatUrlForDisplay('mailto:a@b.example')).toBe('a@b.example');
    expect(formatUrlForDisplay('tel:+1555')).toBe('tel:+1555');
  });

  it('knows which URLs a scanner can open', () => {
    expect(isAbsoluteUrl('https://example.com')).toBe(true);
    expect(isAbsoluteUrl('mailto:a@b.example')).toBe(true);
    expect(isAbsoluteUrl('/shop')).toBe(false);
    expect(isAbsoluteUrl('shop.html')).toBe(false);
  });
});

describe('contrast', () => {
  it('parses hex and rgb colors', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseColor('#1f3a5f80')).toEqual({ r: 31, g: 58, b: 95 });
    expect(parseColor('rgb(0, 128, 255)')).toEqual({ r: 0, g: 128, b: 255 });
    expect(parseColor('hsl(10 50% 50%)')).toBeUndefined();
    expect(parseColor('rgb(300, 0, 0)')).toBeUndefined();
  });

  it('computes WCAG ratios', () => {
    expect(
      contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })
    ).toBeCloseTo(21, 5);
  });

  it('accepts dark-on-light with contrast and rejects the rest', () => {
    expect(isScannablePair('#1f3a5f', '#ffffff')).toBe(true);
    expect(isScannablePair('#ffffff', '#1f3a5f')).toBe(false); // inverted
    expect(isScannablePair('#ffee00', '#ffffff')).toBe(false); // too faint
    expect(isScannablePair('hsl(0 0% 0%)', '#ffffff')).toBe(false); // cannot verify
  });
});
