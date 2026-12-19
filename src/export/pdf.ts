import { err, ok, type Result } from '../result.js';
import { withWarnings } from '../utils/warnings.js';

import type { ExportOptions } from './options.js';
import { exportSingleFileHtml } from './single-file.js';

export type PdfEngineName = 'playwright' | 'puppeteer';

export interface PdfOptions extends ExportOptions {
  /** Which headless-browser package to use. Defaults to the first one found. */
  engine?: 'auto' | PdfEngineName;
  /** Path to a Chrome/Chromium binary, if the engine's own is not installed. */
  executablePath?: string;
  /** Extra browser flags, such as `["--no-sandbox"]` inside some containers. */
  launchArgs?: string[];
}

// Just the parts of Playwright and Puppeteer used here, so neither package is
// needed to compile or install this library.
interface PdfPage {
  setContent(html: string, options: { waitUntil: 'load' }): Promise<void>;
  evaluate(expression: string): Promise<unknown>;
  pdf(options: {
    preferCSSPageSize: boolean;
    printBackground: boolean;
    tagged: boolean;
    outline: boolean;
  }): Promise<Uint8Array>;
}
interface PdfBrowser {
  newPage(): Promise<PdfPage>;
  close(): Promise<void>;
}
type Launch = (options: Record<string, unknown>) => Promise<PdfBrowser>;

type Namespace = Record<string, unknown>;

async function importModule(name: string): Promise<Namespace | undefined> {
  try {
    return (await import(name)) as Namespace;
  } catch {
    // Not resolvable from this package. Try the caller's project folder next.
  }
  try {
    const { createRequire } = await import('node:module');
    return createRequire(`${process.cwd()}/`)(name) as Namespace;
  } catch {
    return undefined;
  }
}

/** Reads an export from a module namespace or its CommonJS `default`. */
function pick(module: Namespace, key: string): unknown {
  const fromDefault = (module['default'] as Namespace | undefined)?.[key];
  return module[key] ?? fromDefault;
}

async function findLauncher(
  engine: 'auto' | PdfEngineName
): Promise<{ name: PdfEngineName; launch: Launch } | undefined> {
  const candidates: PdfEngineName[] =
    engine === 'auto' ? ['playwright', 'puppeteer'] : [engine];
  for (const name of candidates) {
    const module = await importModule(name);
    if (module === undefined) continue;
    const target = name === 'playwright' ? pick(module, 'chromium') : module;
    const launch =
      target === undefined ? undefined : pick(target as Namespace, 'launch');
    if (typeof launch === 'function') {
      return {
        name,
        launch: (launchOptions) =>
          (launch as Launch).call(target, launchOptions),
      };
    }
  }
  return undefined;
}

/**
 * Renders the catalog to PDF with a headless browser, so the PDF matches what
 * the browser prints, with clickable links. Playwright or Puppeteer must be
 * installed in your project; this package does not install a browser for you.
 */
export async function exportPdf(
  input: unknown,
  options: PdfOptions = {}
): Promise<Result<Uint8Array>> {
  const engine = options.engine ?? 'auto';
  const launcher = await findLauncher(engine);
  if (launcher === undefined) {
    const wanted = engine === 'auto' ? 'playwright or puppeteer' : engine;
    return err({
      code: 'pdf-engine-missing',
      message: `PDF export needs ${wanted}, which could not be loaded. Install one in your project (for example "npm install playwright && npx playwright install chromium"), or use exportSingleFileHtml and print to PDF yourself.`,
    });
  }

  const html = await exportSingleFileHtml(input, options);
  if (!html.ok) return html;

  let browser: PdfBrowser | undefined;
  try {
    browser = await launcher.launch({
      headless: true,
      ...(options.executablePath !== undefined && {
        executablePath: options.executablePath,
      }),
      ...(options.launchArgs !== undefined && { args: options.launchArgs }),
    });
    const page = await browser.newPage();
    await page.setContent(html.value, { waitUntil: 'load' });
    await page.evaluate('document.fonts.ready.then(() => true)');
    const pdf = await page.pdf({
      preferCSSPageSize: true,
      printBackground: true,
      // Structure tags and bookmarks make the PDF readable by assistive tech
      // and navigable. Older browser versions ignore options they do not know.
      tagged: true,
      outline: true,
    });
    return withWarnings(ok(new Uint8Array(pdf)), html.warnings);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return err(
      {
        code: 'pdf-failed',
        message: `${launcher.name} could not create the PDF: ${reason}. If the browser is not installed, run its install command (for Playwright: "npx playwright install chromium"); inside containers you may need launchArgs: ["--no-sandbox"].`,
      },
      html.warnings
    );
  } finally {
    await browser?.close().catch(() => undefined);
  }
}
