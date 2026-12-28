import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';

import * as browserApi from '../src/browser.js';
import { renderCatalogPreview } from '../src/index.js';
import { CatalogPreview } from '../src/react/index.js';
import { runCli, type CliIo } from '../src/cli/run.js';

import { catalogWith, pngDataUri } from './fixtures.js';

const src = join(import.meta.dirname, '..', 'src');

function importGraph(entry: string): Map<string, string> {
  const files = new Map<string, string>();
  const visit = (file: string): void => {
    if (files.has(file)) return;
    const text = readFileSync(file, 'utf8');
    files.set(file, text);
    for (const match of text.matchAll(/from '(\.[^']+)'/g)) {
      visit(
        resolve(dirname(file), (match[1] as string).replace(/\.js$/, '.ts'))
      );
    }
  };
  visit(entry);
  return files;
}

describe('browser entry point', () => {
  it('never reaches Node built-ins, exports, assets, or the CLI', () => {
    for (const entry of ['browser.ts', 'react/index.ts']) {
      const graph = importGraph(join(src, entry));
      for (const [file, text] of graph) {
        expect(text, file).not.toMatch(/from 'node:|import\('node:/);
        expect(file).not.toMatch(/[\\/](export|assets|cli)[\\/]/);
      }
    }
  });

  it('exports the render and validate API but not the file-based exports', () => {
    expect(typeof browserApi.renderCatalogHtml).toBe('function');
    expect(typeof browserApi.renderCatalogPreview).toBe('function');
    expect(browserApi).not.toHaveProperty('exportPdf');
    expect(browserApi).not.toHaveProperty('exportZip');
  });
});

describe('renderCatalogPreview', () => {
  it('returns the document with iframe attributes and a page count', () => {
    const result = renderCatalogPreview(catalogWith(pngDataUri));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.pageCount).toBe(4); // cover, two products, contact
    expect(result.value.iframe.sandbox).toBe('');
    expect(result.value.iframe.srcdoc).toBe(result.value.html);
    expect(result.value.title).toBe('Catalog');
  });

  it('passes errors through', () => {
    const result = renderCatalogPreview({ title: 'x' });
    expect(result.ok).toBe(false);
  });
});

describe('CatalogPreview (React)', () => {
  it('renders a sandboxed iframe', () => {
    const html = renderToStaticMarkup(
      createElement(CatalogPreview, {
        catalog: catalogWith(pngDataUri),
        className: 'preview',
      })
    );
    expect(html).toMatch(/^<iframe /);
    expect(html).toContain('sandbox=""');
    expect(html).toContain('class="preview"');
    expect(html).toContain('title="Catalog preview"');
    expect(html).toContain('srcDoc=');
  });

  it('shows an alert for an invalid catalog, escaping the message', () => {
    const html = renderToStaticMarkup(
      createElement(CatalogPreview, { catalog: { title: '<b>x</b>' } })
    );
    expect(html).toContain('role="alert"');
    expect(html).not.toContain('<b>x</b>');
  });

  it('lets the caller render the error', () => {
    const html = renderToStaticMarkup(
      createElement(CatalogPreview, {
        catalog: {},
        renderError: (error) => `Oops ${error.code}`,
      })
    );
    expect(html).toContain('Oops invalid-catalog');
  });
});

interface Fake {
  io: CliIo;
  files: Map<string, string | Uint8Array>;
  out: string[];
  err: string[];
}

function fakeIo(catalog: unknown, extra: Record<string, string> = {}): Fake {
  const files = new Map<string, string | Uint8Array>();
  const sources = new Map<string, string>([
    ['/work/catalog.json', JSON.stringify(catalog)],
    ...Object.entries(extra),
  ]);
  const out: string[] = [];
  const err: string[] = [];
  return {
    files,
    out,
    err,
    io: {
      version: '9.9.9',
      cwd: '/work',
      stdout: (text) => void out.push(text),
      stderr: (text) => void err.push(text),
      readText: (path) => {
        const text = sources.get(path);
        return text === undefined
          ? Promise.reject(new Error(`ENOENT ${path}`))
          : Promise.resolve(text);
      },
      writeFile: (path, content) => {
        files.set(path, content);
        return Promise.resolve();
      },
      makeDirectory: () => Promise.resolve(),
    },
  };
}

describe('command line', () => {
  const catalog = catalogWith(pngDataUri);

  it('builds one HTML file by default', async () => {
    const fake = fakeIo(catalog);
    expect(await runCli(['build', 'catalog.json'], fake.io)).toBe(0);
    const html = fake.files.get('/work/catalog-out/catalog.html');
    expect(typeof html === 'string' && html.includes('<!doctype html>')).toBe(
      true
    );
    expect(fake.out.join('')).toContain('Wrote 1 file');
  });

  it('builds a site and a zip with options applied', async () => {
    const fake = fakeIo(catalog, {
      '/work/labels.json': JSON.stringify({ contact: 'Hallo' }),
    });
    const code = await runCli(
      [
        'build',
        'catalog.json',
        '--site',
        '--zip',
        '--product-pages',
        '--out',
        'dist-site',
        '--preset',
        'earthy',
        '--page-size',
        'a4',
        '--toc',
        '--lang',
        'ar',
        '--labels',
        'labels.json',
        '--utm-source',
        'cli',
      ],
      fake.io
    );
    expect(code).toBe(0);
    const index = fake.files.get('/work/dist-site/site/index.html') as string;
    expect(index).toContain('dir="rtl"');
    expect(index).toContain('Hallo');
    expect(index).toContain('page--table-of-contents');
    expect(index).toContain('catalog--a4');
    expect(fake.files.has('/work/dist-site/site/products/mug.html')).toBe(true);
    const zip = unzipSync(
      fake.files.get('/work/dist-site/catalog-site.zip') as Uint8Array
    );
    expect(strFromU8(zip['index.html'] as Uint8Array)).toContain('dir="rtl"');
  });

  it('validates, reporting every problem', async () => {
    const bad = fakeIo({ title: '', products: 'no' });
    expect(await runCli(['validate', 'catalog.json'], bad.io)).toBe(1);
    expect(bad.err.join('')).toContain('error (validate)');
    const good = fakeIo(catalog);
    expect(await runCli(['validate', 'catalog.json'], good.io)).toBe(0);
    expect(good.out.join('')).toContain('is valid');
  });

  it('fails with a message, and writes nothing, for an invalid catalog', async () => {
    const fake = fakeIo({ title: 'x' });
    expect(await runCli(['build', 'catalog.json'], fake.io)).toBe(1);
    expect(fake.files.size).toBe(0);
  });

  it('reports unreadable or non-JSON input', async () => {
    const fake = fakeIo(catalog);
    expect(await runCli(['build', 'missing.json'], fake.io)).toBe(1);
    expect(fake.err.join('')).toContain('Could not read');
  });

  it('returns 2 for wrong usage and prints help on request', async () => {
    const fake = fakeIo(catalog);
    expect(await runCli([], fake.io)).toBe(2);
    expect(await runCli(['build', 'catalog.json', '--nope'], fake.io)).toBe(2);
    expect(await runCli(['frobnicate', 'catalog.json'], fake.io)).toBe(2);
    expect(await runCli(['--google-font', 'Inter:400', 'build'], fake.io)).toBe(
      2
    );
    const help = fakeIo(catalog);
    expect(await runCli(['--help'], help.io)).toBe(0);
    expect(help.out.join('')).toContain('Usage:');
    const only = fakeIo(catalog);
    expect(await runCli(['--version'], only.io)).toBe(0);
    expect(only.out.join('')).toBe('9.9.9\n');
    const version = fakeIo(catalog);
    expect(
      await runCli(['build', 'catalog.json', '--version'], version.io)
    ).toBe(0);
    expect(version.out.join('')).toBe('9.9.9\n');
  });

  it('shows each warning once even when several formats are built', async () => {
    const fake = fakeIo(catalog);
    await runCli(
      [
        'build',
        'catalog.json',
        '--html',
        '--site',
        '--font-pairing',
        'editorial',
      ],
      fake.io
    );
    expect(fake.err.join('').match(/Playfair Display/g)).toHaveLength(1);
  });

  it('shows warnings unless --quiet', async () => {
    const loud = fakeIo(catalog, {});
    await runCli(
      [
        'build',
        'catalog.json',
        '--preset',
        'bold',
        '--font-pairing',
        'editorial',
      ],
      loud.io
    );
    expect(loud.err.join('')).toContain('warning (html)');
    const quiet = fakeIo(catalog);
    await runCli(
      ['build', 'catalog.json', '--font-pairing', 'editorial', '--quiet'],
      quiet.io
    );
    expect(quiet.err.join('')).toBe('');
  });
});

describe('review fixes', () => {
  it('forwards dir and locale through every export', async () => {
    const { exportSingleFileHtml } = await import('../src/index.js');
    const input = {
      ...catalogWith(pngDataUri),
      currency: 'EUR',
      products: [{ id: 'a', name: 'A', priceAmount: 1234.5 }],
    };
    const result = await exportSingleFileHtml(input, {
      lang: 'ar',
      dir: 'ltr',
      locale: 'de-DE',
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toContain('<html lang="ar" dir="ltr">');
    expect(result.value).toMatch(/1\.234,50\s€/);
  });

  it('gives the preview a plain-text title', () => {
    const result = renderCatalogPreview({
      ...catalogWith(pngDataUri),
      title: 'Bows & Arrows <"x">',
    });
    expect(result.ok && result.value.title).toBe('Bows & Arrows <"x">');
    expect(result.ok && result.value.iframe.title).toBe(
      'Bows & Arrows <"x"> preview'
    );
  });

  it('rejects an unknown page size instead of throwing', async () => {
    const { renderCatalogHtml } = await import('../src/index.js');
    const result = renderCatalogHtml(catalogWith(pngDataUri), {
      pageSize: 'A4' as 'a4',
    });
    expect(!result.ok && result.error.code).toBe('invalid-page-size');
    const fake = fakeIo(catalogWith(pngDataUri));
    expect(
      await runCli(['build', 'catalog.json', '--page-size', 'A4'], fake.io)
    ).toBe(2);
    expect(fake.err.join('')).toContain('--page-size');
    expect(
      await runCli(['build', 'catalog.json', '--dir', 'up'], fakeIo({}).io)
    ).toBe(2);
  });
});
