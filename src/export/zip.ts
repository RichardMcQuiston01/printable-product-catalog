import { strToU8, zipSync, type Zippable } from 'fflate';

import type { Result } from '../result.js';

import { exportStaticSite, type StaticSiteOptions } from './static-site.js';

// A fixed timestamp keeps the same catalog producing byte-identical zips.
const fixedModifiedTime = new Date('2000-01-01T00:00:00Z');

/**
 * Zips the static site. Returns the bytes; the caller saves or uploads them.
 * Images and fonts are already compressed, so they are stored as-is.
 */
export async function exportZip(
  input: unknown,
  options: StaticSiteOptions = {}
): Promise<Result<Uint8Array>> {
  const site = await exportStaticSite(input, options);
  if (!site.ok) return site;

  const entries: Zippable = {};
  for (const file of site.value.files) {
    entries[file.path] =
      typeof file.content === 'string'
        ? [strToU8(file.content), { level: 6, mtime: fixedModifiedTime }]
        : [file.content, { level: 0, mtime: fixedModifiedTime }];
  }
  return { ok: true, value: zipSync(entries), warnings: site.warnings };
}
