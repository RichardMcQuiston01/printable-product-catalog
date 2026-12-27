import { describe, expect, it } from 'vitest';

import {
  labelsForLanguage,
  localeLabels,
  renderCatalogHtml,
  validateCatalog,
} from '../src/index.js';

import { catalogWith, pngDataUri } from './fixtures.js';

function render(
  input: unknown,
  options: Parameters<typeof renderCatalogHtml>[1] = {}
): { html: string; warnings: string[] } {
  const result = renderCatalogHtml(input, options);
  if (!result.ok) throw new Error(result.error.message);
  return { html: result.value, warnings: result.warnings };
}

const priced = (extra: Record<string, unknown>, product = {}) => ({
  ...catalogWith(pngDataUri, extra),
  products: [
    { id: 'mug', name: 'Mug', images: [], priceAmount: 1234.5, ...product },
  ],
});

describe('price formatting', () => {
  it('formats priceAmount with the catalog currency and locale', () => {
    const { html } = render(priced({ currency: 'eur' }), { locale: 'de-DE' });
    expect(html).toMatch(/1\.234,50\s€/);
  });

  it('uses the lang as the locale when none is given', () => {
    const { html } = render(priced({ currency: 'USD' }));
    expect(html).toContain('$1,234.50');
  });

  it('lets a product currency beat the catalog currency', () => {
    const { html } = render(priced({ currency: 'USD' }, { currency: 'JPY' }));
    expect(html).toContain('¥1,235');
  });

  it('keeps a hand-written price', () => {
    const { html } = render(priced({ currency: 'USD' }, { price: 'From $5' }));
    expect(html).toContain('From $5');
    expect(html).not.toContain('1,234');
  });

  it('warns and shows a plain number without a currency', () => {
    const { html, warnings } = render(priced({}));
    expect(html).toContain('1,234.5');
    expect(warnings.join(' ')).toContain('no "currency"');
  });

  it('warns instead of failing for a locale Intl rejects', () => {
    const { html, warnings } = render(priced({ currency: 'USD' }), {
      locale: 'not a locale!',
    });
    expect(html).toContain('1234.5');
    expect(warnings.join(' ')).toContain('could not format its price');
  });

  it('rejects bad amounts and currency codes with their paths', () => {
    const result = validateCatalog({
      ...priced({ currency: 'dollars' }),
      products: [{ id: 'a', name: 'A', priceAmount: -1 }],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const paths = result.error.details?.map((issue) => issue.path);
    expect(paths).toContain('currency');
    expect(paths).toContain('products[0].priceAmount');
  });
});

describe('localization and direction', () => {
  it('uses bundled labels for the language, and your labels win', () => {
    const { html } = render(catalogWith(pngDataUri), {
      lang: 'fr-CA',
      labels: { contact: 'Nous joindre' },
    });
    expect(html).toContain('Nous joindre');
    expect(html).toContain('Page 2');
    expect(html).not.toContain('>Contact<');
  });

  it('falls back to English for languages without a bundle', () => {
    expect(labelsForLanguage('sv')).toBeUndefined();
    const { html } = render(catalogWith(pngDataUri), { lang: 'sv' });
    expect(html).toContain('<h2>Contact</h2>');
  });

  it('bundles every label in every language', () => {
    const keys = Object.keys(localeLabels['en'] ?? {}).sort();
    for (const [lang, labels] of Object.entries(localeLabels)) {
      expect(Object.keys(labels).sort(), lang).toEqual(keys);
      for (const value of Object.values(labels)) expect(value).not.toBe('');
    }
  });

  it('sets rtl for Arabic and lets dir override', () => {
    expect(render(catalogWith(pngDataUri), { lang: 'ar' }).html).toContain(
      '<html lang="ar" dir="rtl">'
    );
    expect(
      render(catalogWith(pngDataUri), { lang: 'ar', dir: 'ltr' }).html
    ).toContain('dir="ltr"');
    expect(render(catalogWith(pngDataUri)).html).toContain('dir="ltr"');
  });

  it('rejects an invalid dir', () => {
    const result = renderCatalogHtml(catalogWith(pngDataUri), {
      dir: 'up' as 'ltr',
    });
    expect(!result.ok && result.error.code).toBe('invalid-dir');
  });

  it('uses logical CSS properties so layouts mirror in rtl', () => {
    const { html } = render(catalogWith(pngDataUri));
    expect(html).not.toMatch(/(?:^|[\s;{])(?:left|right):/m);
    expect(html).not.toMatch(/(?:padding|margin|border)-(?:left|right)/);
  });
});
