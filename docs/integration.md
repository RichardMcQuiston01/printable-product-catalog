# Integration guides

Your project owns the catalog data and decides where outputs are saved. This package turns data into HTML, a site, a zip, or a PDF and returns it.

Pick the entry point that fits where your code runs:

| Import                                                 | Runs in                       | Has                                                                                                           |
| ------------------------------------------------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `@richardmcquiston01/create-printable-catalog`         | Node 20+                      | Everything: `exportSingleFileHtml`, `exportStaticSite`, `exportZip`, `exportPdf`, plus the browser-safe parts |
| `@richardmcquiston01/create-printable-catalog/browser` | Browsers, workers, Node       | `renderCatalogHtml`, `renderCatalogPreview`, `validateCatalog`, themes, QR, labels                            |
| `@richardmcquiston01/create-printable-catalog/react`   | React 18+ (browser or server) | `CatalogPreview` component                                                                                    |

Every function returns a `Result`: check `ok`, then use `value`, or read `error`. `warnings` lists problems that were fixed automatically.

## Plain Node script

```ts
import { readFile, writeFile } from 'node:fs/promises';
import {
  exportPdf,
  exportSingleFileHtml,
} from '@richardmcquiston01/create-printable-catalog';

const catalog: unknown = JSON.parse(await readFile('catalog.json', 'utf8'));

const html = await exportSingleFileHtml(catalog, { baseDir: '.' });
if (!html.ok) throw new Error(html.error.message);
html.warnings.forEach((warning) => console.warn(warning));
await writeFile('catalog.html', html.value);

// PDF needs playwright or puppeteer installed in your project.
const pdf = await exportPdf(catalog, { baseDir: '.' });
if (pdf.ok) await writeFile('catalog.pdf', pdf.value);
```

Or skip the script and use the [command line](#command-line).

## Next.js route handler

Exports use Node (`node:fs`, a headless browser), so run them in a Node.js route, never in the edge runtime or a client component.

```ts
// app/api/catalog/pdf/route.ts
import { exportPdf } from '@richardmcquiston01/create-printable-catalog';
import catalog from '@/data/catalog.json';

export const runtime = 'nodejs';

export async function GET(): Promise<Response> {
  const result = await exportPdf(catalog, {
    baseDir: process.cwd() + '/public',
    allowRemote: false,
  });
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 422 });
  }
  return new Response(result.value, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="catalog.pdf"',
    },
  });
}
```

- If the catalog comes from a request body or a database, treat it as untrusted: keep `allowRemote: false` (or only list images you host), and point `baseDir` at a folder that holds only images. The package already refuses files outside `baseDir`.
- Serverless hosts usually have no Chromium. Use a Chromium build made for them and pass its path with `executablePath`, or generate PDFs in a long-running service or during your build.
- To show a live preview in a client component, use `CatalogPreview` below.

## Vite single-page app (React)

The browser entry points have no Node dependencies, so rendering happens in the user's browser with no server.

```tsx
import { useMemo, useState } from 'react';
import { CatalogPreview } from '@richardmcquiston01/create-printable-catalog/react';
import { renderCatalogHtml } from '@richardmcquiston01/create-printable-catalog/browser';
import type { RenderOptions } from '@richardmcquiston01/create-printable-catalog/browser';

export function Editor({ catalog }: { catalog: unknown }) {
  const [preset, setPreset] = useState<'classic' | 'modern'>('classic');
  // Memoize options so the preview only re-renders when something changes.
  const options = useMemo<RenderOptions>(
    () => ({ theme: { preset } }),
    [preset]
  );

  const download = (): void => {
    const result = renderCatalogHtml(catalog, options);
    if (!result.ok) return;
    const url = URL.createObjectURL(
      new Blob([result.value], { type: 'text/html' })
    );
    const link = Object.assign(document.createElement('a'), {
      href: url,
      download: 'catalog.html',
    });
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <select
        value={preset}
        onChange={(e) => setPreset(e.target.value as 'classic' | 'modern')}
      >
        <option>classic</option>
        <option>modern</option>
      </select>
      <button onClick={download}>Download HTML</button>
      <CatalogPreview
        catalog={catalog}
        options={options}
        onWarnings={console.warn}
      />
    </>
  );
}
```

- In the browser, images are not inlined for you (that needs file access). Use `https:` URLs or `data:` URIs in the catalog, and the downloaded HTML will show them as long as they stay reachable.
- To get a PDF in the browser, open the downloaded file and use "Print" then "Save as PDF". The sandboxed preview frame cannot be printed from the parent page (its empty `sandbox` gives it a separate origin), so offer the download for printing.
- Not React? `renderCatalogPreview(catalog, options)` returns `{ html, pageCount, iframe: { srcdoc, sandbox, title } }`; put those on any `<iframe>`.

## Command line

```bash
npx @richardmcquiston01/create-printable-catalog build catalog.json --html --pdf --out dist
npx @richardmcquiston01/create-printable-catalog build catalog.json --site --zip --product-pages --base-url /catalog/
npx @richardmcquiston01/create-printable-catalog validate catalog.json
```

Always use the scoped name with `npx` (or run it from your project's `node_modules/.bin`): a bare `npx create-printable-catalog` would fetch a different, unscoped package. Run it with `--help` for every option. Relative image paths are read from the folder that holds `catalog.json` (change it with `--base-dir`). The CLI is a thin wrapper over the same functions, and uses exit code 0 for success, 1 when the catalog or an output failed, and 2 for wrong usage.

## Editor support

Add `"$schema": "./node_modules/@richardmcquiston01/create-printable-catalog/catalog.schema.json"` to a catalog JSON file for autocomplete and typo checks in editors such as VS Code. The runtime still validates everything; the schema is a convenience and rejects unknown fields, which the runtime ignores.
