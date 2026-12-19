import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resolveAsset } from '../src/assets/resolve-asset.js';
import { sniffFontType, sniffImageType } from '../src/assets/sniff.js';

import { fakeWoff2, pngBytes, pngDataUri } from './fixtures.js';

describe('sniffing', () => {
  it('identifies images and fonts by content', () => {
    expect(sniffImageType(pngBytes)?.mimeType).toBe('image/png');
    expect(
      sniffImageType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))?.extension
    ).toBe('jpg');
    expect(
      sniffImageType(new TextEncoder().encode('<svg xmlns="x"></svg>'))
        ?.mimeType
    ).toBe('image/svg+xml');
    expect(sniffImageType(new TextEncoder().encode('hello'))).toBeUndefined();
    expect(sniffFontType(fakeWoff2)?.extension).toBe('woff2');
    expect(sniffFontType(pngBytes)).toBeUndefined();
  });
});

describe('resolveAsset', () => {
  let folder = '';

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'catalog-test-'));
  });
  afterEach(async () => {
    vi.unstubAllGlobals();
    await rm(folder, { recursive: true, force: true });
  });

  it('decodes data URIs', async () => {
    const result = await resolveAsset(pngDataUri, 'image');
    expect(result.ok && result.value.mimeType).toBe('image/png');
  });

  it('decodes URL-encoded SVG data URIs', async () => {
    const svg = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"/>')}`;
    const result = await resolveAsset(svg, 'image');
    expect(result.ok && result.value.extension).toBe('svg');
  });

  it('uses in-memory assets by src', async () => {
    const result = await resolveAsset('logo.png', 'image', {
      assets: { 'logo.png': pngBytes },
    });
    expect(result.ok).toBe(true);
  });

  it('reads files inside baseDir', async () => {
    await writeFile(join(folder, 'mug.png'), pngBytes);
    const result = await resolveAsset('mug.png', 'image', { baseDir: folder });
    expect(result.ok).toBe(true);
  });

  it('refuses paths that escape baseDir', async () => {
    const inner = join(folder, 'inner');
    await mkdir(inner);
    await writeFile(join(folder, 'secret.png'), pngBytes);
    const result = await resolveAsset('../secret.png', 'image', {
      baseDir: inner,
    });
    expect(!result.ok && result.error.code).toBe('asset-forbidden');
  });

  it('refuses symlinks that point outside baseDir', async () => {
    const inner = join(folder, 'inner');
    await mkdir(inner);
    await writeFile(join(folder, 'secret.png'), pngBytes);
    await symlink(join(folder, 'secret.png'), join(inner, 'link.png'));
    const result = await resolveAsset('link.png', 'image', { baseDir: inner });
    expect(!result.ok && result.error.code).toBe('asset-forbidden');
  });

  it('reports a missing file clearly', async () => {
    const result = await resolveAsset('nope.png', 'image', { baseDir: folder });
    expect(!result.ok && result.error.code).toBe('asset-not-found');
  });

  it('rejects files that are not the expected kind', async () => {
    await writeFile(join(folder, 'notes.png'), 'just text');
    const result = await resolveAsset('notes.png', 'image', {
      baseDir: folder,
    });
    expect(!result.ok && result.error.code).toBe('asset-unsupported');
  });

  it('enforces the size limit', async () => {
    await writeFile(join(folder, 'mug.png'), pngBytes);
    const result = await resolveAsset('mug.png', 'image', {
      baseDir: folder,
      maxAssetBytes: 10,
    });
    expect(!result.ok && result.error.code).toBe('asset-too-large');
  });

  it('downloads remote images', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(pngBytes, { status: 200 }))
    );
    const result = await resolveAsset('https://example.com/mug.png', 'image');
    expect(result.ok).toBe(true);
  });

  it('reports failed downloads and honors allowRemote', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 404 }))
    );
    const failed = await resolveAsset('https://example.com/x.png', 'image');
    expect(!failed.ok && failed.error.code).toBe('asset-fetch-failed');
    const blocked = await resolveAsset('https://example.com/x.png', 'image', {
      allowRemote: false,
    });
    expect(!blocked.ok && blocked.error.code).toBe('asset-forbidden');
  });

  it('rejects other schemes', async () => {
    const result = await resolveAsset('file:///etc/passwd', 'image');
    expect(!result.ok && result.error.code).toBe('asset-unsupported');
  });
});
