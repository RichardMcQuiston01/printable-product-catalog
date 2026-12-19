export { err, ok } from './result.js';
export type { CatalogError, Result } from './result.js';

export { renderCatalogHtml } from './render/render-catalog.js';
export type { RenderOptions } from './render/render-catalog.js';
export { validateCatalog } from './validate/validate-catalog.js';
export { exportPdf } from './export/pdf.js';
export type { PdfEngineName, PdfOptions } from './export/pdf.js';
export type { ExportOptions } from './export/options.js';
export { exportSingleFileHtml } from './export/single-file.js';
export { exportStaticSite } from './export/static-site.js';
export type {
  SiteFile,
  StaticSite,
  StaticSiteOptions,
} from './export/static-site.js';
export { exportZip } from './export/zip.js';
export type { AssetSourceOptions } from './assets/resolve-asset.js';
export { generateQrSvg } from './qr/qr-svg.js';
export type { QrSvgOptions } from './qr/qr-svg.js';
export { defaultTheme, resolveTheme, themeToCss } from './theme/theme.js';

export type {
  Brand,
  BrandContact,
  BuiltInTemplateId,
  Catalog,
  CustomizationOption,
  FontFaceSpec,
  ImageRef,
  Labels,
  PageSize,
  PageSpec,
  PageTemplate,
  Product,
  ProductLink,
  QrErrorCorrection,
  QrOptions,
  TemplateContext,
  Theme,
  ThemeFonts,
  ThemeOverrides,
  ThemePalette,
  UtmParameters,
} from './schema/types.js';
