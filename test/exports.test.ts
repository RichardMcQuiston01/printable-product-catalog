import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { strFromU8, unzipSync } from 'fflate';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  exportSingleFileHtml,
  exportStaticSite,
  exportZip,
  renderCatalogHtml,
} from '../src/index.js';

import { catalogWith, fakeWoff2, pngBytes, pngDataUri } from './fixtures.js';

function pathsOf(site: { files: { path: string }[] }): string[] {
  return site.files.map((file) => file.path).sort();
}

describe('exportSingleFileHtml', () => {
  let folder = '';
  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'catalog-export-'));
  });
  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  it('inlines local, in-memory, and data images', async () => {
    await writeFile(join(folder, 'mug.png'), pngBytes);
    const result = await exportSingleFileHtml(
      catalogWith('mug.png', {
        brand: { name: 'Acme', logo: { src: 'logo.png', alt: 'Logo' } },
      }),
      { baseDir: folder, assets: { 'logo.png': pngBytes } }
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).not.toContain('src="mug.png"');
    expect(result.value).not.toContain('src="logo.png"');
    expect(result.value).toContain('src="data:image/png;base64,');
    expect(result.warnings).toEqual([]);
  });

  it('keeps the original address and warns when an image cannot be loaded', async () => {
    const result = await exportSingleFileHtml(catalogWith('missing.png'), {
      baseDir: folder,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toContain('src="missing.png"');
    expect(
      result.warnings.some((warning) => warning.includes('missing.png'))
    ).toBe(true);
  });

  it('embeds fonts as data URIs', async () => {
    const result = await exportSingleFileHtml(catalogWith(pngDataUri), {
      fontFaces: [{ family: 'Test Font', src: 'font.woff2', weight: '700' }],
      assets: { 'font.woff2': fakeWoff2 },
      theme: { fonts: { heading: "'Test Font', serif" } },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toContain(
      '@font-face { font-family: "Test Font"; src: url("data:font/woff2;base64,'
    );
    expect(result.value).toContain('font-weight: 700');
  });

  it('skips unreadable fonts with a warning', async () => {
    const result = await exportSingleFileHtml(catalogWith(pngDataUri), {
      fontFaces: [{ family: 'Ghost', src: 'ghost.woff2' }],
      baseDir: folder,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).not.toContain('@font-face');
    expect(result.warnings.some((warning) => warning.includes('Ghost'))).toBe(
      true
    );
  });

  it('rejects an invalid font family before reading anything', async () => {
    const result = await exportSingleFileHtml(catalogWith(pngDataUri), {
      fontFaces: [{ family: 'x"; } body { display:none', src: 'f.woff2' }],
    });
    expect(!result.ok && result.error.code).toBe('invalid-font-face');
  });

  it('returns validation errors unchanged', async () => {
    const result = await exportSingleFileHtml({});
    expect(!result.ok && result.error.code).toBe('invalid-catalog');
  });
});

describe('exportStaticSite', () => {
  it('writes index.html and de-duplicated hashed assets', async () => {
    const result = await exportStaticSite(catalogWith(pngDataUri));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const paths = pathsOf(result.value);
    expect(paths).toHaveLength(2);
    expect(paths[1]).toBe('index.html');
    expect(paths[0]).toMatch(/^assets\/images\/[0-9a-f]{12}\.png$/);
    const index = result.value.files.find((file) => file.path === 'index.html');
    expect(index?.content).toContain(`src="${paths[0]}"`);
    expect(index?.content).not.toContain('data:image');
  });

  it('adds product pages with ../ asset paths and links the grid to them', async () => {
    const result = await exportStaticSite(
      catalogWith(pngDataUri, {
        pages: [{ template: 'product-grid', productIds: ['mug', 'cup'] }],
      }),
      { productPages: true }
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const byPath = new Map(
      result.value.files.map((file) => [file.path, file.content])
    );
    expect(byPath.get('index.html')).toContain(
      '<a href="products/mug.html">Mug</a>'
    );
    const page = byPath.get('products/mug.html');
    expect(page).toContain('src="../assets/images/');
    expect(page).toContain('<title>Mug · Catalog</title>');
  });

  it('prefixes assets and pages with baseUrl', async () => {
    const result = await exportStaticSite(
      catalogWith(pngDataUri, {
        pages: [{ template: 'product-grid', productIds: ['mug'] }],
      }),
      { productPages: true, baseUrl: 'https://cdn.example.com/catalog' }
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const index = result.value.files.find((file) => file.path === 'index.html');
    expect(index?.content).toContain(
      'src="https://cdn.example.com/catalog/assets/images/'
    );
    expect(index?.content).toContain(
      'href="https://cdn.example.com/catalog/products/mug.html"'
    );
  });

  it('rejects an unsafe baseUrl', async () => {
    const result = await exportStaticSite(catalogWith(pngDataUri), {
      baseUrl: 'javascript:alert(1)',
    });
    expect(!result.ok && result.error.code).toBe('invalid-base-url');
  });

  it('stores fonts under assets/fonts and references them relatively', async () => {
    const result = await exportStaticSite(catalogWith(pngDataUri), {
      fontFaces: [{ family: 'Test Font', src: 'f.woff2' }],
      assets: { 'f.woff2': fakeWoff2 },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(
      pathsOf(result.value).some((path) => path.startsWith('assets/fonts/'))
    ).toBe(true);
    const index = result.value.files.find((file) => file.path === 'index.html');
    expect(index?.content).toMatch(
      /url\("assets\/fonts\/[0-9a-f]{12}\.woff2"\)/
    );
  });
});

describe('exportZip', () => {
  it('zips the site and is reproducible', async () => {
    const options = { productPages: true };
    const first = await exportZip(catalogWith(pngDataUri), options);
    const second = await exportZip(catalogWith(pngDataUri), options);
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(first.value).toEqual(second.value);

    const entries = unzipSync(first.value);
    expect(Object.keys(entries).sort()).toEqual(
      expect.arrayContaining([
        'index.html',
        'products/mug.html',
        'products/cup.html',
      ])
    );
    expect(strFromU8(entries['index.html'] as Uint8Array)).toContain(
      '<!doctype html>'
    );
  });
});

describe('renderCatalogHtml options', () => {
  it('rejects font faces with unsafe URLs', () => {
    const result = renderCatalogHtml(catalogWith(pngDataUri), {
      fontFaces: [
        { family: 'X', src: 'https://a.example/f.woff2")} body{display:none' },
      ],
    });
    expect(!result.ok && result.error.code).toBe('invalid-font-face');
  });

  it('ignores unsafe product hrefs', () => {
    const result = renderCatalogHtml(
      catalogWith(pngDataUri, {
        pages: [{ template: 'product-grid', productIds: ['mug'] }],
      }),
      { productHref: () => 'javascript:alert(1)' }
    );
    expect(result.ok && result.value).not.toContain('javascript:');
  });
});
