import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  builtInThemes,
  checkThemeContrast,
  exportPdf,
  exportSingleFileHtml,
  fontPairings,
  renderCatalogHtml,
  resolveTheme,
  validateCatalog,
} from '../src/index.js';
import { parseGoogleFontsCss } from '../src/assets/google-fonts.js';
import {
  buildGoogleFontsUrl,
  googleFontsLinks,
} from '../src/render/google-fonts.js';

import { catalogWith, fakeWoff2, pngDataUri } from './fixtures.js';

function render(
  input: unknown,
  options: Parameters<typeof renderCatalogHtml>[1] = {}
): { html: string; warnings: string[] } {
  const result = renderCatalogHtml(input, options);
  if (!result.ok) throw new Error(result.error.message);
  return { html: result.value, warnings: result.warnings };
}

const withPages = (pages: unknown[], extra: Record<string, unknown> = {}) =>
  catalogWith(pngDataUri, { pages, ...extra });

describe('theme presets and font pairings', () => {
  it.each(Object.entries(builtInThemes))(
    '%s passes WCAG AA contrast',
    (_name, theme) => {
      expect(checkThemeContrast(theme)).toEqual([]);
    }
  );

  it('layers preset, then font pairing, then your own values', () => {
    const theme = resolveTheme({
      preset: 'earthy',
      fontPairing: 'system-sans',
      palette: { accent: '#112233' },
    });
    expect(theme.palette.primary).toBe(builtInThemes.earthy.palette.primary);
    expect(theme.palette.accent).toBe('#112233');
    expect(theme.fonts.heading).toBe(fontPairings['system-sans'].heading);
  });

  it('rejects unknown preset and pairing names', () => {
    const result = validateCatalog(
      catalogWith(pngDataUri, { theme: { preset: 'neon', fontPairing: 'x' } })
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const codes = result.error.details?.map((issue) => issue.code);
    expect(codes).toContain('invalid-preset');
    expect(codes).toContain('invalid-font-pairing');
  });

  it('warns when a Google pairing is not loaded, and not when it is', () => {
    const input = catalogWith(pngDataUri, {
      theme: { fontPairing: 'editorial' },
    });
    expect(render(input).warnings.join(' ')).toContain('Playfair Display');
    const loaded = render(input, {
      googleFonts: fontPairings.editorial.googleFonts,
    });
    expect(loaded.warnings.join(' ')).not.toContain('not loaded');
  });

  it('warns about low-contrast custom colors', () => {
    const warnings = checkThemeContrast(
      resolveTheme({ palette: { mutedText: '#aaaaaa' } })
    );
    expect(warnings.join(' ')).toContain('mutedText');
  });
});

describe('Google Fonts', () => {
  it('builds a sorted css2 URL', () => {
    const url = buildGoogleFontsUrl([
      { family: 'Playfair Display', weights: [700, 400] },
      { family: 'Lato', weights: [400], italic: true },
    ]);
    expect(url.ok && url.value).toBe(
      'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Lato:ital,wght@0,400;1,400&display=swap'
    );
  });

  it('rejects family names that could break out of the URL', () => {
    const links = googleFontsLinks([{ family: 'Lato"><script>' }]);
    expect(links.ok).toBe(false);
    expect(googleFontsLinks([{ family: 'Lato', weights: [450] }]).ok).toBe(
      false
    );
  });

  it('adds preconnect and stylesheet links to the page', () => {
    const { html } = render(catalogWith(pngDataUri), {
      googleFonts: [{ family: 'Inter', weights: [400, 600] }],
    });
    expect(html).toContain('rel="preconnect" href="https://fonts.gstatic.com"');
    expect(html).toContain('family=Inter:wght@400;600&amp;display=swap');
  });

  const css = `/* latin-ext */
@font-face { font-family: 'Inter'; font-style: normal; font-weight: 400; src: url(https://fonts.gstatic.com/s/inter/ext.woff2) format('woff2'); unicode-range: U+0100-02AF; }
/* latin */
@font-face { font-family: 'Inter'; font-style: normal; font-weight: 400; src: url(https://fonts.gstatic.com/s/inter/latin.woff2) format('woff2'); unicode-range: U+0000-00FF, U+0131; }
/* cyrillic */
@font-face { font-family: 'Inter'; font-style: normal; font-weight: 400; src: url(https://fonts.gstatic.com/s/inter/cyr.woff2) format('woff2'); unicode-range: U+0400-045F; }
/* latin */
@font-face { font-family: 'Inter'; font-weight: 600; src: url(https://evil.example/x.woff2); }`;

  it('keeps only chosen subsets and fonts.gstatic.com files', () => {
    const faces = parseGoogleFontsCss(css, ['latin', 'latin-ext']);
    expect(faces.map((face) => face.src)).toEqual([
      'https://fonts.gstatic.com/s/inter/ext.woff2',
      'https://fonts.gstatic.com/s/inter/latin.woff2',
    ]);
    expect(faces[1]?.unicodeRange).toBe('U+0000-00FF, U+0131');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('embeds downloaded fonts with their unicode-range (mocked network)', async () => {
    const fetchMock = vi.fn((url: string | URL | Request) => {
      const address = String(url);
      return Promise.resolve(
        address.includes('googleapis.com')
          ? new Response(css)
          : new Response(fakeWoff2)
      );
    });
    vi.stubGlobal('fetch', fetchMock);
    const result = await exportSingleFileHtml(catalogWith(pngDataUri), {
      googleFonts: [{ family: 'Inter' }],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toContain('font-family: "Inter"');
    expect(result.value).toContain('unicode-range: U+0000-00FF, U+0131');
    expect(result.value).toContain('data:font/woff2;base64,');
    expect(result.value).not.toContain('fonts.googleapis.com');
  });

  it('falls back to system fonts with a warning when Google is unreachable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('offline')))
    );
    const result = await exportSingleFileHtml(catalogWith(pngDataUri), {
      googleFonts: [{ family: 'Inter' }],
    });
    expect(result.ok).toBe(true);
    expect(result.warnings.join(' ')).toContain('system fonts');
  });
});

describe('new templates', () => {
  const products = [
    {
      id: 'a',
      name: 'Alpha',
      price: '$5',
      features: ['Waterproof', 'Light'],
      customizations: [{ name: 'Color', choices: ['Red', 'Blue'] }],
      images: [
        { src: pngDataUri, alt: 'Alpha one' },
        { src: pngDataUri, alt: 'Alpha two' },
      ],
    },
    {
      id: 'b',
      name: 'Beta',
      features: ['waterproof'],
      customizations: [],
      images: [],
    },
  ];
  const base = { title: 'T', brand: { name: 'B' }, products };

  it('renders a section divider that titles later pages in the header', () => {
    const { html } = render(
      {
        ...base,
        pages: [
          { template: 'section-divider', title: 'Outdoor', subtitle: 'Gear' },
          { template: 'product-hero', productId: 'a' },
        ],
      },
      { chrome: { header: 'section' } }
    );
    expect(html).toContain('<h2 class="divider__title">Outdoor</h2>');
    expect(html).toContain(
      '<div class="page__header" aria-hidden="true">Outdoor</div>'
    );
    // The divider itself has no running header or footer.
    const divider = html
      .split('<section')
      .find((s) => s.includes('divider__title'));
    expect(divider).not.toContain('page__header');
  });

  it('renders feature columns and warns about too many or no items', () => {
    const many = Array.from({ length: 14 }, (_, i) => ({ title: `Item ${i}` }));
    const { html, warnings } = render({
      ...base,
      pages: [
        { template: 'feature-columns', title: 'Why us', items: many },
        { template: 'feature-columns' },
      ],
    });
    expect(html).toContain('Item 11');
    expect(html).not.toContain('Item 12');
    expect(warnings.join(' ')).toContain('only the first 12');
    expect(warnings.join(' ')).toContain('has no "items"');
  });

  it('renders an accessible comparison table', () => {
    const { html } = render({
      ...base,
      pages: [{ template: 'comparison-table', productIds: ['a', 'b'] }],
    });
    expect(html).toContain('<th scope="col">');
    expect(html).toContain('<th scope="row">Price</th>');
    // Case-insensitive match: Beta's "waterproof" counts as Alpha's feature.
    expect(html).toMatch(
      /Waterproof<\/th><td><span aria-hidden="true">✓<\/span>.*?<td><span aria-hidden="true">✓/
    );
    expect(html).toContain('<span class="sr-only">Not included</span>');
    expect(html).toContain('alt=""');
  });

  it('caps comparison tables at five products', () => {
    const many = Array.from({ length: 6 }, (_, i) => ({
      id: `p${i}`,
      name: `P${i}`,
      images: [],
    }));
    const { warnings } = render({
      title: 'T',
      brand: { name: 'B' },
      products: many,
      pages: [
        { template: 'comparison-table', productIds: many.map((p) => p.id) },
      ],
    });
    expect(warnings.join(' ')).toContain('only the first 5');
  });

  it('renders a gallery with a class per image count', () => {
    const { html } = render({
      ...base,
      pages: [{ template: 'gallery', productId: 'a' }],
    });
    expect(html).toContain('gallery gallery--2');
    expect(html).toContain('alt="Alpha two"');
  });

  it('renders customization options as chips', () => {
    const { html } = render({
      ...base,
      pages: [{ template: 'customization-options', productId: 'a' }],
    });
    expect(html).toContain(
      '<h3>Color</h3><ul class="chips"><li>Red</li><li>Blue</li></ul>'
    );
  });

  it('escapes page text in the new templates', () => {
    const { html } = render({
      ...base,
      pages: [
        {
          template: 'feature-columns',
          title: '<img src=x onerror=alert(1)>',
          items: [{ title: '<b>x</b>', text: '"><script>' }],
        },
      ],
    });
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
  });

  it('requires a product or products where needed', () => {
    const result = renderCatalogHtml({
      ...base,
      pages: [{ template: 'gallery' }],
    });
    expect(result.ok).toBe(false);
  });
});

describe('per-product templates and table of contents', () => {
  it('uses product.template, then catalog.productTemplate', () => {
    const input = catalogWith(pngDataUri, {
      productTemplate: 'product-detail',
    });
    (input.products[0] as Record<string, unknown>)['template'] = 'gallery';
    const { html } = render(input);
    expect(html).toContain('class="page page--gallery"');
    expect(html).toContain('class="page page--product-detail"');
    expect(html).not.toContain('class="page page--product-hero"');
  });

  it('reports an unknown product template with its path', () => {
    const input = catalogWith(pngDataUri);
    (input.products[1] as Record<string, unknown>)['template'] = 'nope';
    const result = renderCatalogHtml(input);
    expect(!result.ok && result.error.path).toBe('products[1].template');
  });

  it('adds a contents page after the cover with correct numbers and links', () => {
    const { html } = render(catalogWith(pngDataUri, { tableOfContents: true }));
    expect(html).toContain('page--table-of-contents" id="page-2"');
    expect(html).toContain('<nav aria-label="Contents">');
    expect(html).toContain(
      '<a href="#page-3"><span class="toc__title">Mug</span>'
    );
    expect(html).toContain('<span class="toc__page">4</span>');
    expect(html).toContain('id="page-5"'); // cover, contents, 2 products, contact
  });

  it('leaves pages out of the contents with toc:false', () => {
    const { html } = render(
      catalogWith(pngDataUri, {
        tableOfContents: true,
        pages: [
          { template: 'cover' },
          { template: 'product-hero', productId: 'mug', toc: false },
          { template: 'product-hero', productId: 'cup' },
        ],
      })
    );
    expect(html).not.toContain('toc__title">Mug<');
    expect(html).toContain('toc__title">Cup<');
  });

  it('splits long contents over several numbered pages', () => {
    const products = Array.from({ length: 45 }, (_, i) => ({
      id: `p${i}`,
      name: `Product ${i}`,
      images: [],
    }));
    const { html } = render({
      title: 'T',
      brand: { name: 'B' },
      products,
      tableOfContents: true,
    });
    expect(
      html.match(/page--table-of-contents/g)?.length
    ).toBeGreaterThanOrEqual(3);
    expect(html).toContain('Contents (continued)');
    // Product 0 sits after cover + 3 contents pages (45 products + contact = 46 entries).
    expect(html).toContain(
      '<a href="#page-5"><span class="toc__title">Product 0'
    );
  });

  it('indents pages inside a section', () => {
    const { html } = render(
      catalogWith(pngDataUri, {
        tableOfContents: true,
        pages: [
          { template: 'cover' },
          { template: 'section-divider', title: 'S' },
          { template: 'product-hero', productId: 'mug' },
        ],
      })
    );
    expect(html).toContain('toc__item--level1');
    expect(html).toContain('toc__item--level2');
  });
});

describe('running header and footer', () => {
  it('shows the brand footer and page numbers by default, but not on the cover', () => {
    const { html } = render(catalogWith(pngDataUri));
    expect(html).toContain('<span>Page 2</span>');
    expect(html).not.toContain('Page 1<');
  });

  it('honors chrome options', () => {
    const { html } = render(catalogWith(pngDataUri), {
      chrome: { header: 'catalog-title', footer: 'none', pageNumbers: false },
    });
    expect(html).toContain('class="page__header" aria-hidden="true">Catalog<');
    expect(html).not.toContain('<footer');
  });

  it('rejects invalid chrome options', () => {
    const result = renderCatalogHtml(catalogWith(pngDataUri), {
      chrome: { header: 'big' as 'none' },
    });
    expect(!result.ok && result.error.code).toBe('invalid-chrome-options');
  });
});

describe('custom template contract', () => {
  it('adds template css once and exposes new context fields', () => {
    let seen: { pageNumber: number; section?: string } | undefined;
    const custom = {
      css: '.page--promo { color: var(--color-accent); }',
      chrome: false,
      outlineTitle: () => 'Promo',
      render: (ctx: { pageNumber: number; section?: string }) => {
        seen = ctx;
        return '<h2>Promo</h2>';
      },
    };
    const { html } = render(
      withPages([{ template: 'promo' }, { template: 'promo' }], {
        tableOfContents: true,
      }),
      { templates: { promo: custom } }
    );
    expect(html.match(/\.page--promo \{/g)).toHaveLength(1);
    expect(seen?.pageNumber).toBe(3); // contents, promo, promo
    expect(html).toContain('toc__title">Promo<');
  });

  it('rejects css that could close the style element', () => {
    const result = renderCatalogHtml(withPages([{ template: 'promo' }]), {
      templates: {
        promo: { css: '</style><script>x</script>', render: () => '' },
      },
    });
    expect(!result.ok && result.error.code).toBe('invalid-template-css');
  });

  it('lets templates report warnings', () => {
    const { warnings } = render(withPages([{ template: 'promo' }]), {
      templates: { promo: { render: ({ warn }) => (warn('heads up'), '') } },
    });
    expect(warnings).toContain('heads up');
  });
});

describe('PDF accessibility', () => {
  it('produces a tagged PDF with bookmarks', async (context) => {
    const result = await exportPdf(
      catalogWith(pngDataUri, { tableOfContents: true }),
      { engine: 'playwright', launchArgs: ['--no-sandbox'] }
    );
    if (!result.ok && result.error.code === 'pdf-engine-missing') {
      context.skip();
      return;
    }
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const text = new TextDecoder('latin1').decode(result.value);
    expect(text).toContain('/StructTreeRoot');
    expect(text).toContain('/Outlines');
  });
});
