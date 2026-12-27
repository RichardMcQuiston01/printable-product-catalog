import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { renderCatalogHtml, type PageTemplate } from '../src/index.js';

const sample: unknown = JSON.parse(
  readFileSync(
    new URL('../examples/sample-catalog.json', import.meta.url),
    'utf8'
  )
);

const minimal = {
  title: 'Catalog',
  brand: { name: 'Acme' },
  products: [
    { id: 'a', name: 'Alpha', description: 'First.', images: [] },
    { id: 'b', name: 'Beta', description: 'Second.', images: [] },
  ],
};

function renderOrFail(
  input: unknown,
  options?: Parameters<typeof renderCatalogHtml>[1]
): string {
  const result = renderCatalogHtml(input, options);
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

describe('renderCatalogHtml', () => {
  it('renders the sample catalog', () => {
    const html = renderOrFail(sample);
    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain('<title>Spring Collection 2027</title>');
    expect(html.match(/<section class="page /g)).toHaveLength(6);
    expect(html).toContain('--color-primary: #23424a;');
  });

  it('defaults to cover, one page per product, and contact', () => {
    const html = renderOrFail(minimal);
    expect(html).toContain('page--cover');
    expect(html.match(/class="page page--product-hero"/g)).toHaveLength(2);
    expect(html).toContain('page--contact');
  });

  it('escapes user text', () => {
    const html = renderOrFail({
      ...minimal,
      title: '<script>alert(1)</script>',
      products: [
        { id: 'a', name: '"><img src=x onerror=alert(1)>', images: [] },
      ],
    });
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;script&gt;');
  });

  it('uses Letter by default and A4 on request', () => {
    expect(renderOrFail(minimal)).toContain('size: letter');
    const a4 = renderOrFail(minimal, { pageSize: 'a4' });
    expect(a4).toContain('size: A4');
    expect(a4).toContain('catalog--a4');
  });

  it('shows a placeholder and warns when a product has no image', () => {
    const result = renderCatalogHtml(minimal);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toContain('image-placeholder');
    expect(
      result.warnings.some((warning) => warning.includes('no usable image'))
    ).toBe(true);
  });

  it('applies option theme overrides over the catalog theme', () => {
    const html = renderOrFail(
      { ...minimal, theme: { palette: { primary: '#111111' } } },
      { theme: { palette: { primary: '#222222' } } }
    );
    expect(html).toContain('--color-primary: #222222;');
  });

  it('returns an error for an unsafe option theme', () => {
    const result = renderCatalogHtml(minimal, {
      theme: { palette: { primary: 'red; x' } },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('invalid-theme');
  });

  it('returns an error naming an unknown template', () => {
    const result = renderCatalogHtml({
      ...minimal,
      pages: [{ template: 'fancy' }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('unknown-template');
      expect(result.error.message).toContain('"fancy"');
    }
  });

  it('requires a productId for product templates', () => {
    const result = renderCatalogHtml({
      ...minimal,
      pages: [{ template: 'product-hero' }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('missing-product');
  });

  it('supports custom templates', () => {
    const banner: PageTemplate = {
      render: ({ catalog }) =>
        `<p class="banner">${catalog.products.length} products</p>`,
    };
    const html = renderOrFail(
      { ...minimal, pages: [{ template: 'banner' }] },
      { templates: { banner } }
    );
    expect(html).toContain('<p class="banner">2 products</p>');
  });

  it('turns a throwing template into an error result', () => {
    const broken: PageTemplate = {
      render: () => {
        throw new Error('boom');
      },
    };
    const result = renderCatalogHtml(
      { ...minimal, pages: [{ template: 'broken' }] },
      { templates: { broken } }
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toContain('boom');
  });

  it('localizes labels', () => {
    const html = renderOrFail(sample, {
      labels: { features: 'Eigenschaften' },
      lang: 'de',
    });
    expect(html).toContain('Eigenschaften');
    expect(html).toContain('<html lang="de" dir="ltr">');
  });

  it('matches the HTML snapshot for the sample catalog', () => {
    expect(renderOrFail(sample)).toMatchSnapshot();
  });
});
