import { contentHash } from '../assets/encoding.js';
import { mapCatalogImages, prepareAssets } from '../assets/prepare-assets.js';
import type { ResolvedAsset } from '../assets/resolve-asset.js';
import { renderCatalogHtml } from '../render/render-catalog.js';
import { err, ok, type Result } from '../result.js';
import type { Catalog } from '../schema/types.js';
import { withWarnings } from '../utils/warnings.js';

import { pickRenderOptions, type ExportOptions } from './options.js';

export interface StaticSiteOptions extends ExportOptions {
  /** Also write `products/<id>.html`, and link product names in grids to them. */
  productPages?: boolean;
  /**
   * Prefix for every asset and page URL, such as `"/catalog/"` or
   * `"https://cdn.example.com/catalog/"`. Defaults to relative paths, which
   * work from any folder or sub-path.
   */
  baseUrl?: string;
}

export interface SiteFile {
  /** Forward-slash path relative to the site root. */
  path: string;
  content: string | Uint8Array;
}

/** Files for the caller to write to disk or upload; nothing is saved here. */
export interface StaticSite {
  files: SiteFile[];
}

const baseUrlPattern = /^(?:https?:\/\/[^\s"'<>()\\]+|\/[^\s"'<>()\\]*)$/;

async function storeAssets(
  assets: Iterable<ResolvedAsset>,
  folder: string,
  files: Map<string, SiteFile>
): Promise<Map<ResolvedAsset, string>> {
  const paths = new Map<ResolvedAsset, string>();
  for (const asset of assets) {
    const path = `assets/${folder}/${await contentHash(asset.bytes)}.${asset.extension}`;
    paths.set(asset, path);
    files.set(path, { path, content: asset.bytes });
  }
  return paths;
}

/**
 * Builds a deployable site: `index.html`, hashed files under `assets/`, and
 * optionally one page per product. Open `index.html` from disk or host the
 * folder anywhere (GitHub Pages, Vercel, an S3 bucket).
 */
export async function exportStaticSite(
  input: unknown,
  options: StaticSiteOptions = {}
): Promise<Result<StaticSite>> {
  if (options.baseUrl !== undefined && !baseUrlPattern.test(options.baseUrl)) {
    return err({
      code: 'invalid-base-url',
      message: `"baseUrl" must start with "https://", "http://", or "/" and contain no spaces or quotes, but was "${options.baseUrl}".`,
    });
  }

  const prepared = await prepareAssets(input, options);
  if (!prepared.ok) return prepared;
  const { catalog, images, fonts } = prepared.value;

  const files = new Map<string, SiteFile>();
  const imagePaths = await storeAssets(images.values(), 'images', files);
  const fontPaths = await storeAssets(
    fonts.map(({ asset }) => asset),
    'fonts',
    files
  );

  const baseUrl = options.baseUrl?.replace(/\/*$/, '/');
  // Pages in `products/` sit one folder deep, so relative URLs need "../".
  const prefixFor = (depth: number): string => baseUrl ?? '../'.repeat(depth);

  const renderPage = (pageCatalog: Catalog, depth: number): Result<string> => {
    const prefix = prefixFor(depth);
    const mapped = mapCatalogImages(pageCatalog, (src) => {
      const asset = images.get(src);
      const path = asset === undefined ? undefined : imagePaths.get(asset);
      return path === undefined ? src : `${prefix}${path}`;
    });
    return renderCatalogHtml(mapped, {
      ...pickRenderOptions(options),
      fontFaces: fonts.flatMap(({ face, asset }) => {
        const path = fontPaths.get(asset);
        return path === undefined ? [] : [{ ...face, src: `${prefix}${path}` }];
      }),
      ...(options.productPages === true && {
        productHref: (productId: string) =>
          `${prefixFor(depth)}products/${productId}.html`,
      }),
    });
  };

  const warnings = [...prepared.warnings];
  const index = renderPage(catalog, 0);
  if (!index.ok) return withWarnings(index, warnings);
  warnings.push(...index.warnings);
  files.set('index.html', { path: 'index.html', content: index.value });

  if (options.productPages === true) {
    for (const product of catalog.products) {
      const page = renderPage(
        {
          ...catalog,
          title: `${product.name} · ${catalog.title}`,
          pages: [{ template: 'product-detail', productId: product.id }],
        },
        1
      );
      if (!page.ok) return withWarnings(page, warnings);
      warnings.push(...page.warnings);
      const path = `products/${product.id}.html`;
      files.set(path, { path, content: page.value });
    }
  }

  return ok({ files: [...files.values()] }, [...new Set(warnings)]);
}
