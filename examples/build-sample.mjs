// Builds every export of the sample catalog into examples/out/.
// Run with: npm run example   (PDF needs playwright or puppeteer installed)
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  exportPdf,
  exportSingleFileHtml,
  exportStaticSite,
  exportZip,
} from '../dist/index.js';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, 'out');
const catalog = JSON.parse(
  await readFile(join(here, 'sample-catalog.json'), 'utf8')
);

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

function report(name, result) {
  result.warnings.forEach((warning) => console.warn(`[${name}] ${warning}`));
  if (!result.ok) console.error(`[${name}] failed: ${result.error.message}`);
  return result.ok;
}

const single = await exportSingleFileHtml(catalog);
if (report('html', single)) {
  await writeFile(join(outDir, 'catalog.html'), single.value);
}

const site = await exportStaticSite(catalog, { productPages: true });
if (report('site', site)) {
  for (const file of site.value.files) {
    const target = join(outDir, 'site', file.path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, file.content);
  }
}

const zip = await exportZip(catalog, { productPages: true });
if (report('zip', zip))
  await writeFile(join(outDir, 'catalog-site.zip'), zip.value);

const pdf = await exportPdf(catalog, { launchArgs: ['--no-sandbox'] });
if (report('pdf', pdf)) await writeFile(join(outDir, 'catalog.pdf'), pdf.value);

console.log(`Wrote exports to ${outDir}`);
