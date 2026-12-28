import type { AssetSourceOptions } from '../assets/resolve-asset.js';
import type { RenderOptions } from '../render/render-catalog.js';
import type { FontFaceSpec, GoogleFontSpec } from '../schema/types.js';

/** Options shared by every export. Page options come from {@link RenderOptions}. */
export interface ExportOptions
  extends
    Omit<RenderOptions, 'fontFaces' | 'productHref' | 'googleFonts'>,
    AssetSourceOptions {
  /** Fonts to embed. `src` is a file path, URL, or data URI that is read for you. */
  fontFaces?: FontFaceSpec[];
  /**
   * Google Fonts to download and embed, so the output works offline and
   * prints the same everywhere. Needs network access (see `allowRemote`).
   */
  googleFonts?: GoogleFontSpec[];
  /** Subsets to embed. Defaults to `["latin", "latin-ext"]`. */
  googleFontSubsets?: string[];
}

/** Copies only the rendering options, so export-only options never reach the renderer. */
export function pickRenderOptions(options: ExportOptions): RenderOptions {
  return {
    ...(options.pageSize !== undefined && { pageSize: options.pageSize }),
    ...(options.lang !== undefined && { lang: options.lang }),
    ...(options.dir !== undefined && { dir: options.dir }),
    ...(options.locale !== undefined && { locale: options.locale }),
    ...(options.theme !== undefined && { theme: options.theme }),
    ...(options.templates !== undefined && { templates: options.templates }),
    ...(options.labels !== undefined && { labels: options.labels }),
    ...(options.chrome !== undefined && { chrome: options.chrome }),
    ...(options.qr !== undefined && { qr: options.qr }),
    ...(options.utm !== undefined && { utm: options.utm }),
  };
}
