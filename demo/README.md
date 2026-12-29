# Demo

A small Vite and React app that shows the package working in a browser: pick a layout, theme, fonts, page size, and language, watch the live preview, then download the HTML, print to PDF, or download the catalog JSON.

All products are fictional (the "Northwind" sample in `../examples`), and the images are generated SVGs.

It uses only the browser entry points (`/browser` and `/react`). The static-site, zip, and server-side PDF exports need Node, so the demo points to the command line for those.

## Run it

```bash
npm run build            # in the repository root: builds the package the demo imports
npm install --prefix demo
npm run dev --prefix demo
```

## Deploy

The **Demo** workflow (`.github/workflows/pages.yml`) builds this folder and publishes it to GitHub Pages when `main` changes. Set **Pages > Source** to "GitHub Actions" in the repository settings once. To host it elsewhere (for example Vercel), build with `DEMO_BASE=/` and publish `demo/dist`.
