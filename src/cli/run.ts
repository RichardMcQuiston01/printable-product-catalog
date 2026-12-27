import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import type { PdfOptions } from '../export/pdf.js';
import { exportPdf } from '../export/pdf.js';
import { exportSingleFileHtml } from '../export/single-file.js';
import {
  exportStaticSite,
  type StaticSiteOptions,
} from '../export/static-site.js';
import { exportZip } from '../export/zip.js';
import { builtInThemes, fontPairings } from '../theme/presets.js';
import { validateCatalog } from '../validate/validate-catalog.js';
import type { Result } from '../result.js';
import type {
  ChromeOptions,
  GoogleFontSpec,
  PageSize,
  ThemeOverrides,
} from '../schema/types.js';

/** What the command line needs from the outside world, so tests can fake it. */
export interface CliIo {
  version: string;
  cwd: string;
  stdout(text: string): void;
  stderr(text: string): void;
  readText(path: string): Promise<string>;
  writeFile(path: string, content: string | Uint8Array): Promise<void>;
  makeDirectory(path: string): Promise<void>;
}

const usage = `create-printable-catalog: build a printable product catalog from JSON

Usage:
  create-printable-catalog build <catalog.json> [options]
  create-printable-catalog validate <catalog.json>

Build outputs (default: --html):
  --html              One self-contained HTML file: <out>/catalog.html
  --site              Static website folder: <out>/site/
  --zip               Zipped static website: <out>/catalog-site.zip
  --pdf               PDF (needs playwright or puppeteer): <out>/catalog.pdf
  --out <folder>      Output folder (default: ./catalog-out)

Look and feel:
  --page-size <size>  letter or a4
  --preset <name>     ${Object.keys(builtInThemes).join(', ')}
  --font-pairing <n>  ${Object.keys(fontPairings).join(', ')}
  --google-font <f>   "Family" or "Family:400,700" (repeatable); embedded in the output
  --toc               Add a table of contents
  --header <kind>     none, brand, catalog-title, section
  --footer <kind>     brand, catalog-title, none
  --no-page-numbers   Hide page numbers
  --lang <code>       Language, such as es or ar (also picks bundled labels and direction)
  --dir <ltr|rtl>     Text direction
  --locale <code>     Locale for formatting priceAmount, such as de-DE
  --labels <file>     JSON file that overrides the built-in text

Links and sites:
  --utm-source <v>  --utm-medium <v>  --utm-campaign <v>
  --product-pages     Also write a page per product (with --site or --zip)
  --base-url <url>    Prefix for site URLs, such as /catalog/

Files and PDF:
  --base-dir <folder> Where relative image paths are read from (default: the catalog's folder)
  --no-sandbox        Pass --no-sandbox to the PDF browser (some containers need it)

Other:
  --quiet             Hide warnings
  --help, --version

Exit codes: 0 success, 1 the catalog or an output failed, 2 wrong usage.
`;

function parseGoogleFont(text: string): GoogleFontSpec | undefined {
  const [family, weightText] = text.split(':');
  if (family === undefined || family.trim() === '') return undefined;
  if (weightText === undefined) return { family: family.trim() };
  const weights = weightText.split(',').map((weight) => Number(weight.trim()));
  return { family: family.trim(), weights };
}

const shownWarnings = new WeakMap<CliIo, Set<string>>();

function report(
  io: CliIo,
  label: string,
  result: Result<unknown>,
  quiet: boolean
): void {
  if (!quiet) {
    const shown = shownWarnings.get(io) ?? new Set<string>();
    shownWarnings.set(io, shown);
    for (const warning of result.warnings) {
      // Every output format repeats the same catalog warnings; show each once.
      if (shown.has(warning)) continue;
      shown.add(warning);
      io.stderr(`warning (${label}): ${warning}\n`);
    }
  }
  if (!result.ok) {
    io.stderr(`error (${label}): ${result.error.message}\n`);
    for (const detail of result.error.details ?? []) {
      io.stderr(`  - ${detail.message}\n`);
    }
  }
}

/** Runs the command line and returns the process exit code. Nothing here throws. */
export async function runCli(argv: string[], io: CliIo): Promise<number> {
  let parsed: ReturnType<typeof parseArgs>;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
        out: { type: 'string' },
        html: { type: 'boolean' },
        site: { type: 'boolean' },
        zip: { type: 'boolean' },
        pdf: { type: 'boolean' },
        'page-size': { type: 'string' },
        preset: { type: 'string' },
        'font-pairing': { type: 'string' },
        'google-font': { type: 'string', multiple: true },
        toc: { type: 'boolean' },
        header: { type: 'string' },
        footer: { type: 'string' },
        'no-page-numbers': { type: 'boolean' },
        lang: { type: 'string' },
        dir: { type: 'string' },
        locale: { type: 'string' },
        labels: { type: 'string' },
        'utm-source': { type: 'string' },
        'utm-medium': { type: 'string' },
        'utm-campaign': { type: 'string' },
        'product-pages': { type: 'boolean' },
        'base-url': { type: 'string' },
        'base-dir': { type: 'string' },
        'no-sandbox': { type: 'boolean' },
        quiet: { type: 'boolean', short: 'q' },
      },
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    io.stderr(`${reason}\n\n${usage}`);
    return 2;
  }

  const { values, positionals } = parsed;
  if (values['version'] === true) {
    io.stdout(`${io.version}\n`);
    return 0;
  }
  if (values['help'] === true || positionals.length === 0) {
    (positionals.length === 0 && values['help'] !== true
      ? io.stderr
      : io.stdout)(usage);
    return values['help'] === true ? 0 : 2;
  }

  const [command, catalogArg] = positionals;
  if (
    (command !== 'build' && command !== 'validate') ||
    catalogArg === undefined
  ) {
    io.stderr(
      `Expected "build <catalog.json>" or "validate <catalog.json>".\n\n${usage}`
    );
    return 2;
  }
  const quiet = values['quiet'] === true;
  const catalogPath = resolve(io.cwd, catalogArg);

  let catalog: unknown;
  try {
    catalog = JSON.parse(await io.readText(catalogPath));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    io.stderr(`Could not read "${catalogPath}" as JSON: ${reason}\n`);
    return 1;
  }

  if (command === 'validate') {
    const result = validateCatalog(catalog);
    report(io, 'validate', result, quiet);
    if (result.ok) io.stdout(`${catalogArg} is valid.\n`);
    return result.ok ? 0 : 1;
  }

  const text = (name: string): string | undefined => {
    const value = values[name];
    return typeof value === 'string' ? value : undefined;
  };

  let labels: Record<string, string> | undefined;
  const labelsPath = text('labels');
  if (labelsPath !== undefined) {
    try {
      labels = JSON.parse(
        await io.readText(resolve(io.cwd, labelsPath))
      ) as Record<string, string>;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      io.stderr(`Could not read labels from "${labelsPath}": ${reason}\n`);
      return 1;
    }
  }

  const googleFonts: GoogleFontSpec[] = [];
  for (const entry of (values['google-font'] as string[] | undefined) ?? []) {
    const font = parseGoogleFont(entry);
    if (font === undefined) {
      io.stderr(
        `--google-font "${entry}" needs a family name, like "Inter" or "Inter:400,700".\n`
      );
      return 2;
    }
    googleFonts.push(font);
  }

  const preset = text('preset') as ThemeOverrides['preset'] | undefined;
  const fontPairing = text('font-pairing') as
    ThemeOverrides['fontPairing'] | undefined;
  const theme: ThemeOverrides = {
    ...(preset !== undefined && { preset }),
    ...(fontPairing !== undefined && { fontPairing }),
  };
  const [source, medium, campaign] = [
    text('utm-source'),
    text('utm-medium'),
    text('utm-campaign'),
  ];
  const utm = {
    ...(source !== undefined && { source }),
    ...(medium !== undefined && { medium }),
    ...(campaign !== undefined && { campaign }),
  };
  const [header, footer] = [text('header'), text('footer')] as [
    ChromeOptions['header'] | undefined,
    ChromeOptions['footer'] | undefined,
  ];
  const chrome: ChromeOptions = {
    ...(header !== undefined && { header }),
    ...(footer !== undefined && { footer }),
    ...(values['no-page-numbers'] === true && { pageNumbers: false }),
  };

  const input =
    values['toc'] === true && typeof catalog === 'object' && catalog !== null
      ? { ...catalog, tableOfContents: true }
      : catalog;

  const pageSize = text('page-size') as PageSize | undefined;
  if (pageSize !== undefined && !['letter', 'a4'].includes(pageSize)) {
    io.stderr(`--page-size must be "letter" or "a4" but was "${pageSize}".\n`);
    return 2;
  }
  const lang = text('lang');
  const dir = text('dir') as 'ltr' | 'rtl' | undefined;
  if (dir !== undefined && !['ltr', 'rtl'].includes(dir)) {
    io.stderr(`--dir must be "ltr" or "rtl" but was "${dir}".\n`);
    return 2;
  }
  const locale = text('locale');
  const baseUrl = text('base-url');
  const baseDirArg = text('base-dir');
  const options: StaticSiteOptions & PdfOptions = {
    baseDir:
      baseDirArg === undefined
        ? dirname(catalogPath)
        : resolve(io.cwd, baseDirArg),
    ...(pageSize !== undefined && { pageSize }),
    ...(Object.keys(theme).length > 0 && { theme }),
    ...(lang !== undefined && { lang }),
    ...(dir !== undefined && { dir }),
    ...(locale !== undefined && { locale }),
    ...(labels !== undefined && { labels }),
    ...(Object.keys(utm).length > 0 && { utm }),
    ...(Object.keys(chrome).length > 0 && { chrome }),
    ...(googleFonts.length > 0 && { googleFonts }),
    ...(values['product-pages'] === true && { productPages: true }),
    ...(baseUrl !== undefined && { baseUrl }),
    ...(values['no-sandbox'] === true && { launchArgs: ['--no-sandbox'] }),
  };

  const wantsAny = ['html', 'site', 'zip', 'pdf'].some(
    (name) => values[name] === true
  );
  const wants = (name: string): boolean =>
    values[name] === true || (!wantsAny && name === 'html');
  const outDirectory = resolve(io.cwd, text('out') ?? 'catalog-out');
  let failed = false;
  const written: string[] = [];

  const save = async (
    relativePath: string,
    content: string | Uint8Array
  ): Promise<void> => {
    const target = join(outDirectory, relativePath);
    await io.makeDirectory(dirname(target));
    await io.writeFile(target, content);
    written.push(target);
  };

  const attempt = async (
    label: string,
    work: () => Promise<Result<unknown>>
  ): Promise<void> => {
    try {
      const result = await work();
      report(io, label, result, quiet);
      if (!result.ok) failed = true;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      io.stderr(`error (${label}): could not write the output: ${reason}\n`);
      failed = true;
    }
  };

  if (wants('html')) {
    await attempt('html', async () => {
      const result = await exportSingleFileHtml(input, options);
      if (result.ok) await save('catalog.html', result.value);
      return result;
    });
  }
  if (wants('site')) {
    await attempt('site', async () => {
      const result = await exportStaticSite(input, options);
      if (result.ok) {
        for (const file of result.value.files)
          await save(join('site', file.path), file.content);
      }
      return result;
    });
  }
  if (wants('zip')) {
    await attempt('zip', async () => {
      const result = await exportZip(input, options);
      if (result.ok) await save('catalog-site.zip', result.value);
      return result;
    });
  }
  if (wants('pdf')) {
    await attempt('pdf', async () => {
      const result = await exportPdf(input, options);
      if (result.ok) await save('catalog.pdf', result.value);
      return result;
    });
  }

  if (written.length > 0)
    io.stdout(
      `Wrote ${written.length} file${written.length === 1 ? '' : 's'} to ${outDirectory}\n`
    );
  return failed ? 1 : 0;
}
