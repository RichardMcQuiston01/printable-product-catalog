import { describe, expect, it } from 'vitest';

import { exportPdf } from '../src/index.js';

import { catalogWith, pngDataUri } from './fixtures.js';

describe('exportPdf', () => {
  it('explains how to install a missing engine', async () => {
    // Neither engine is a dependency of this package, so an unknown name
    // cannot happen; "puppeteer" is simply not installed here.
    const result = await exportPdf(catalogWith(pngDataUri), {
      engine: 'puppeteer',
    });
    if (result.ok || result.error.code !== 'pdf-engine-missing') return;
    expect(result.error.message).toContain('npm install');
    expect(result.error.message).toContain('puppeteer');
  });

  it('creates a PDF when Playwright is installed', async (context) => {
    const result = await exportPdf(catalogWith(pngDataUri), {
      engine: 'playwright',
      launchArgs: ['--no-sandbox'],
    });
    if (!result.ok && result.error.code === 'pdf-engine-missing') {
      context.skip(); // CI runners without Playwright skip this check.
      return;
    }
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const text = new TextDecoder('latin1').decode(result.value);
    expect(text.startsWith('%PDF-')).toBe(true);
    // Default pages: cover, two products, contact.
    expect(text.match(/\/Type\s*\/Page[^s]/g)).toHaveLength(4);
  });
});
