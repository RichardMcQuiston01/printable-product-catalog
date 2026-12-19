import { describe, expect, it } from 'vitest';

import {
  exportSingleFileHtml,
  renderCatalogHtml,
  validateCatalog,
} from '../src/index.js';

import { pngDataUri } from './fixtures.js';

function catalog(
  extra: Record<string, unknown> = {},
  productExtra: Record<string, unknown> = {}
) {
  return {
    title: 'Catalog',
    brand: { name: 'Acme' },
    products: [
      {
        id: 'mug',
        name: 'Mug',
        description: 'A mug.',
        images: [{ src: pngDataUri, alt: 'A mug' }],
        links: [
          { label: 'Buy', url: 'https://shop.example/mug', qr: true },
          { label: 'Email us', url: 'mailto:sales@shop.example' },
        ],
        ...productExtra,
      },
    ],
    ...extra,
  };
}

function render(
  input: unknown,
  options?: Parameters<typeof renderCatalogHtml>[1]
) {
  const result = renderCatalogHtml(input, options);
  if (!result.ok) throw new Error(result.error.message);
  return result;
}

const qrCount = (html: string): number =>
  html.match(/<figure class="qr">/g)?.length ?? 0;

describe('product links', () => {
  it('shows a button with the readable address, and a QR only where asked', () => {
    const { value } = render(catalog());
    expect(value).toContain(
      '<a class="link__button" href="https://shop.example/mug">Buy</a>'
    );
    expect(value).toContain('<span class="link__url">shop.example/mug</span>');
    expect(value).toContain(
      '<span class="link__url">sales@shop.example</span>'
    );
    expect(qrCount(value)).toBe(1);
  });

  it('shows a Scan to order code for qrTarget', () => {
    const { value } = render(
      catalog({}, { links: [], qrTarget: 'https://shop.example/order' })
    );
    expect(qrCount(value)).toBe(1);
    expect(value).toContain('Scan to order');
    expect(value).toContain('QR code for shop.example/order');
  });

  it('warns and skips a QR for a relative address', () => {
    const result = render(
      catalog({}, { links: [{ label: 'Buy', url: '/shop/mug', qr: true }] })
    );
    expect(qrCount(result.value)).toBe(0);
    expect(result.warnings.join('\n')).toContain('"/shop/mug" was skipped');
  });

  it('ignores a non-boolean qr flag with a warning', () => {
    const result = validateCatalog(
      catalog(
        {},
        { links: [{ label: 'Buy', url: 'https://a.example', qr: 'yes' }] }
      )
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.products[0]?.links[0]).toEqual({
      label: 'Buy',
      url: 'https://a.example',
    });
    expect(result.warnings.join('\n')).toContain('"qr" must be true or false');
  });
});

describe('catalog link', () => {
  const link = {
    label: 'View online',
    url: 'https://acme.example/catalog',
    qr: true,
  };

  it('appears on the cover and the contact page, with a QR on each', () => {
    const { value } = render(catalog({ link }, { links: [] }));
    expect(value).toContain('<p class="cover__link">');
    expect(value).toContain('class="contact__online"');
    expect(qrCount(value)).toBe(2);
    expect(value).toContain('Scan to view online');
  });

  it('shows only the link when qr is off', () => {
    const { value } = render(
      catalog({ link: { ...link, qr: false } }, { links: [] })
    );
    expect(value).toContain('acme.example/catalog');
    expect(qrCount(value)).toBe(0);
  });

  it('drops an unsafe catalog link with a warning', () => {
    const result = validateCatalog(
      catalog({ link: { label: 'x', url: 'javascript:alert(1)' } })
    );
    expect(result.ok && result.value.link).toBeUndefined();
  });
});

describe('UTM tracking', () => {
  const utm = { source: 'catalog', medium: 'print' };

  it('tags hrefs but not the readable address, and tags the QR content', () => {
    const { value } = render(catalog(), { utm });
    expect(value).toContain(
      'href="https://shop.example/mug?utm_source=catalog&amp;utm_medium=print"'
    );
    expect(value).toContain('<span class="link__url">shop.example/mug</span>');
    expect(value).toContain('href="mailto:sales@shop.example"');
  });

  it('rejects invalid UTM options', () => {
    const result = renderCatalogHtml(catalog(), { utm: { source: '' } });
    expect(!result.ok && result.error.code).toBe('invalid-utm');
    const unknown = renderCatalogHtml(catalog(), {
      utm: { sauce: 'x' } as never,
    });
    expect(!unknown.ok && unknown.error.code).toBe('invalid-utm');
  });

  it('reaches the exports', async () => {
    const result = await exportSingleFileHtml(catalog(), { utm });
    expect(result.ok && result.value).toContain('utm_source=catalog');
  });
});

describe('QR options', () => {
  it('uses the theme primary color when it is scannable', () => {
    const { value } = render(
      catalog({ theme: { palette: { primary: '#1f3a5f' } } })
    );
    expect(value).toMatch(/<path fill="#1f3a5f"/);
  });

  it('falls back to the text color, then black, when the primary is too light', () => {
    const light = render(
      catalog({ theme: { palette: { primary: '#ffee00' } } })
    );
    expect(light.value).toMatch(/<path fill="#1c2430"/);
    const none = render(
      catalog({ theme: { palette: { primary: '#ffee00', text: '#ffff00' } } })
    );
    expect(none.value).toMatch(/<path fill="#000000"/);
    expect(none.warnings.join('\n')).toContain('using black on white');
  });

  it('warns when requested colors will not scan', () => {
    const result = render(catalog(), {
      qr: { dark: '#ffee00', light: '#ffffff' },
    });
    expect(result.value).toMatch(/<path fill="#000000"/);
    expect(result.warnings.join('\n')).toContain('may not scan');
  });

  it('applies size and error correction', () => {
    const small = render(catalog(), {
      qr: { sizeMm: 18, errorCorrection: 'L' },
    });
    const large = render(catalog(), {
      qr: { sizeMm: 40, errorCorrection: 'H' },
    });
    expect(small.value).toContain('width="18mm"');
    expect(large.value).toContain('width="40mm"');
    const modules = (html: string): number =>
      Number(/viewBox="0 0 (\d+)/.exec(html)?.[1]);
    expect(modules(large.value)).toBeGreaterThan(modules(small.value));
  });

  it('rejects out-of-range or unsafe QR options', () => {
    for (const qr of [
      { sizeMm: 5 },
      { sizeMm: 500 },
      { errorCorrection: 'Z' },
      { dark: 'red; x' },
    ]) {
      const result = renderCatalogHtml(catalog(), { qr: qr as never });
      expect(!result.ok && result.error.code).toBe('invalid-qr-options');
    }
  });

  it('localizes the captions', () => {
    const { value } = render(
      catalog({}, { links: [], qrTarget: 'https://a.example' }),
      {
        labels: { scanToOrder: 'Jetzt scannen' },
      }
    );
    expect(value).toContain('Jetzt scannen');
  });
});
