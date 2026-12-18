import { describe, expect, it } from 'vitest';

import { validateCatalog } from '../src/index.js';

const minimal = {
  title: 'Catalog',
  brand: { name: 'Acme' },
  products: [{ id: 'mug', name: 'Mug', description: 'A mug.', images: [] }],
};

describe('validateCatalog', () => {
  it('accepts a minimal catalog and fills defaults', () => {
    const result = validateCatalog(minimal);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.products[0]).toMatchObject({
      id: 'mug',
      features: [],
      customizations: [],
      links: [],
    });
  });

  it('rejects non-object input with a descriptive error', () => {
    const result = validateCatalog('nope');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toContain('"title"');
  });

  it('reports every problem with its path', () => {
    const result = validateCatalog({ products: [{ name: 'No id' }] });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const paths = result.error.details?.map((detail) => detail.path);
    expect(paths).toEqual(
      expect.arrayContaining(['title', 'brand', 'products[0].id'])
    );
  });

  it('rejects duplicate product ids', () => {
    const result = validateCatalog({
      ...minimal,
      products: [minimal.products[0], minimal.products[0]],
    });
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.error.details?.[0]?.code).toBe('duplicate-id');
  });

  it('rejects pages that reference unknown products', () => {
    const result = validateCatalog({
      ...minimal,
      pages: [{ template: 'product-hero', productId: 'ghost' }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.error.details?.[0]?.code).toBe('unknown-product');
  });

  it('rejects unsafe theme values instead of passing them to CSS', () => {
    const result = validateCatalog({
      ...minimal,
      theme: {
        palette: { primary: 'red; } body { display: none' },
        fonts: { body: 'Arial; } </style>' },
      },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.details?.map((detail) => detail.code)).toEqual([
        'invalid-color',
        'invalid-font',
      ]);
    }
  });

  it('drops unsafe image and link URLs with warnings', () => {
    const result = validateCatalog({
      ...minimal,
      products: [
        {
          id: 'mug',
          name: 'Mug',
          description: 'A mug.',
          images: [{ src: 'javascript:alert(1)', alt: 'x' }],
          links: [{ label: 'Buy', url: 'javascript:alert(1)' }],
        },
      ],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.products[0]?.images).toEqual([]);
    expect(result.value.products[0]?.links).toEqual([]);
    expect(result.warnings.join('\n')).toContain('products[0].images[0].src');
  });

  it('warns about missing alt text and falls back to the product name', () => {
    const result = validateCatalog({
      ...minimal,
      products: [
        {
          id: 'mug',
          name: 'Mug',
          description: 'd',
          images: [{ src: 'mug.jpg' }],
        },
      ],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.products[0]?.images[0]?.alt).toBe('Mug');
    expect(result.warnings.join('\n')).toContain('alt text is missing');
  });

  it('rejects URLs that hide a scheme with control characters', () => {
    const result = validateCatalog({
      ...minimal,
      products: [
        {
          id: 'mug',
          name: 'Mug',
          description: 'd',
          links: [{ label: 'Buy', url: 'java\nscript:alert(1)' }],
        },
      ],
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.products[0]?.links).toEqual([]);
  });
});
