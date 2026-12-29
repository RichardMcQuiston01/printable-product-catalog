# Export recipes

The package returns data. You decide where it goes. The recipes assume `catalog` is your catalog object and the imports come from `@richardmcquiston01/create-printable-catalog`.

## One HTML file to email or link

```ts
const html = await exportSingleFileHtml(catalog, { baseDir: './images' });
if (html.ok) await writeFile('catalog.html', html.value);
```

Images and fonts are embedded, so the file works offline.

## PDF for printing

```ts
const pdf = await exportPdf(catalog, { pageSize: 'a4' });
if (pdf.ok) await writeFile('catalog.pdf', pdf.value);
```

Needs `playwright` or `puppeteer` in your project (`npm install playwright && npx playwright install chromium`). The PDF has clickable links, bookmarks, and a tagged structure for screen readers. Inside some containers add `launchArgs: ['--no-sandbox']`. Without a browser, save the HTML and use "Print" then "Save as PDF".

## A website folder

```ts
const site = await exportStaticSite(catalog, {
  productPages: true,
  baseUrl: '/catalog/',
});
if (site.ok) {
  for (const file of site.value.files) {
    const target = join('public/catalog', file.path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, file.content);
  }
}
```

Leave `baseUrl` out for relative paths that work from any folder.

## A zip to hand to a client

```ts
const zip = await exportZip(catalog, { productPages: true });
if (zip.ok) await writeFile('catalog-site.zip', zip.value);
```

## A Next.js route that streams a PDF

```ts
export async function GET(): Promise<Response> {
  const pdf = await exportPdf(await loadCatalog(), {
    launchArgs: ['--no-sandbox'],
  });
  if (!pdf.ok)
    return Response.json({ error: pdf.error.message }, { status: 422 });
  return new Response(pdf.value, {
    headers: { 'Content-Type': 'application/pdf' },
  });
}
```

Run it on a Node runtime with a browser installed. Serverless platforms often need a lighter Chromium build; see [integration guides](integration.md).

## Offline and untrusted data

- `allowRemote: false` stops the export from downloading `https://` images. An image that cannot be loaded keeps its original address, so opening the output or generating a PDF can still request it. Remove remote references, or block the browser's network access, when you need fully offline output.
- Relative images cannot leave `baseDir`. Give each customer's catalog its own folder.
- `maxAssetBytes` caps the size of any single image.

## Tracked links

```ts
await exportSingleFileHtml(catalog, {
  utm: { source: 'catalog', medium: 'print', campaign: 'spring' },
});
```

Every http(s) link and QR code gets the parameters. Print one catalog per campaign so each scan is attributable.

## From the command line

```bash
npx @richardmcquiston01/create-printable-catalog build catalog.json --html --site --zip --pdf --toc --out out
```

## Check your output

- Check `warnings` on each result. Use `renderCatalogPreview` to get the page count from `result.value.pageCount` after checking `result.ok`.
- Run `validate` in CI to catch data mistakes before anyone prints.
- Open the PDF and look at the cover, a product page, and the contact page at 100%.
