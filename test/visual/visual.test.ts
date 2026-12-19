// Opt-in visual regression: renders each page of two catalogs in headless
// Chromium and compares it with a stored screenshot.
//
//   npm run test:visual            compare against test/visual/baselines
//   npm run test:visual:update     replace the baselines after an intended change
//
// Screenshots depend on the fonts installed on the machine, so baselines are
// only meaningful on the machine type that produced them. CI does not run this.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';

import { renderCatalogHtml } from '../../src/index.js';

const here = dirname(fileURLToPath(import.meta.url));
const baselines = join(here, 'baselines');
const examples = join(here, '..', '..', 'examples');
const update = process.env['UPDATE_VISUAL'] === '1';
const maxDifferingRatio = 0.002;

interface PageHandle {
  setContent(html: string): Promise<void>;
  evaluate(script: string): Promise<unknown>;
  $$(selector: string): Promise<{ screenshot(): Promise<Buffer> }[]>;
}
interface PlaywrightLike {
  chromium: {
    launch(options: { args: string[] }): Promise<{
      newPage(options: {
        viewport: { width: number; height: number };
      }): Promise<PageHandle>;
      close(): Promise<void>;
    }>;
  };
}

function loadPlaywright(): PlaywrightLike | undefined {
  try {
    return createRequire(`${process.cwd()}/`)('playwright') as PlaywrightLike;
  } catch {
    return undefined;
  }
}

async function screenshotPages(
  playwright: PlaywrightLike,
  html: string
): Promise<Buffer[]> {
  const browser = await playwright.chromium.launch({ args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({
      viewport: { width: 900, height: 1200 },
    });
    await page.setContent(html);
    await page.evaluate('document.fonts.ready.then(() => true)');
    const elements = await page.$$('.page');
    return await Promise.all(elements.map((element) => element.screenshot()));
  } finally {
    await browser.close();
  }
}

const playwright = loadPlaywright();
const cases = ['sample-catalog', 'template-showcase'];

describe.skipIf(
  process.env['VISUAL_TESTS'] !== '1' || playwright === undefined
)('visual regression', () => {
  it.each(cases)('%s pages match their baselines', async (name) => {
    const input: unknown = JSON.parse(
      await readFile(join(examples, `${name}.json`), 'utf8')
    );
    const rendered = renderCatalogHtml(input);
    if (!rendered.ok) throw new Error(rendered.error.message);
    const shots = await screenshotPages(
      playwright as PlaywrightLike,
      rendered.value
    );
    await mkdir(baselines, { recursive: true });

    for (const [index, shot] of shots.entries()) {
      const file = join(baselines, `${name}-${index + 1}.png`);
      if (update || !existsSync(file)) {
        await writeFile(file, shot);
        continue;
      }
      const expected = PNG.sync.read(await readFile(file));
      const actual = PNG.sync.read(shot);
      expect(
        [actual.width, actual.height],
        `${name} page ${index + 1} changed size`
      ).toEqual([expected.width, expected.height]);
      const differing = pixelmatch(
        expected.data,
        actual.data,
        undefined,
        expected.width,
        expected.height,
        { threshold: 0.1 }
      );
      const ratio = differing / (expected.width * expected.height);
      if (ratio > maxDifferingRatio) {
        await writeFile(
          join(baselines, `${name}-${index + 1}.actual.png`),
          shot
        );
      }
      expect(
        ratio,
        `${name} page ${index + 1} differs from its baseline (see *.actual.png)`
      ).toBeLessThanOrEqual(maxDifferingRatio);
    }
  });
});
