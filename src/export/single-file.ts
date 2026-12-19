import { toBase64 } from '../assets/encoding.js';
import { mapCatalogImages, prepareAssets } from '../assets/prepare-assets.js';
import type { ResolvedAsset } from '../assets/resolve-asset.js';
import { renderCatalogHtml } from '../render/render-catalog.js';
import type { Result } from '../result.js';
import { withWarnings } from '../utils/warnings.js';

import { pickRenderOptions, type ExportOptions } from './options.js';

export function toDataUri(asset: ResolvedAsset): string {
  return `data:${asset.mimeType};base64,${toBase64(asset.bytes)}`;
}

/**
 * Renders one HTML file with every image and font embedded, so it can be
 * emailed, opened offline, or linked from a website as a single download.
 * Images that cannot be loaded keep their original address and add a warning.
 */
export async function exportSingleFileHtml(
  input: unknown,
  options: ExportOptions = {}
): Promise<Result<string>> {
  const prepared = await prepareAssets(input, options);
  if (!prepared.ok) return prepared;
  const { catalog, images, fonts } = prepared.value;

  const embedded = mapCatalogImages(catalog, (src) => {
    const asset = images.get(src);
    return asset === undefined ? src : toDataUri(asset);
  });
  const rendered = renderCatalogHtml(embedded, {
    ...pickRenderOptions(options),
    fontFaces: fonts.map(({ face, asset }) => ({
      ...face,
      src: toDataUri(asset),
    })),
  });
  return withWarnings(rendered, prepared.warnings);
}
