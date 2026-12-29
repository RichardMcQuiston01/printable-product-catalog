// Everything here runs in any JavaScript environment (browsers, workers, Node).
// Nothing in this file may import code that needs Node built-ins or a browser
// engine; the exports (PDF, files, zip) live only in index.ts.
export { err, ok } from './result.js';
export type { CatalogError, Result } from './result.js';

export { renderCatalogHtml } from './render/render-catalog.js';
export type { RenderOptions } from './render/render-catalog.js';
export { validateCatalog } from './validate/validate-catalog.js';
export { generateQrSvg } from './qr/qr-svg.js';
export type { QrSvgOptions } from './qr/qr-svg.js';
export { defaultTheme, resolveTheme, themeToCss } from './theme/theme.js';
export { labelsForLanguage, localeLabels } from './render/locale-labels.js';
export { builtInThemes, fontPairings } from './theme/presets.js';
export type { FontPairing } from './theme/presets.js';
import {
  renderCustomizations,
  renderDescription,
  renderFeatures,
  renderImage,
  renderMeta,
  renderPurchase,
} from './templates/shared.js';
import { escapeHtml } from './utils/escape.js';
import { formatUrlForDisplay } from './utils/url.js';

/**
 * Experimental: building blocks for custom templates. They produce the same
 * markup as the built-in templates, so custom pages match. Names and output
 * may change in any minor release.
 */
export const templateHelpers = {
  escapeHtml,
  formatUrlForDisplay,
  renderCustomizations,
  renderDescription,
  renderFeatures,
  renderImage,
  renderMeta,
  renderPurchase,
} as const;

export { checkThemeContrast } from './theme/check-contrast.js';

export type {
  Brand,
  BrandContact,
  BuiltInTemplateId,
  Catalog,
  ChromeOptions,
  CustomizationOption,
  FontFaceSpec,
  FontPairingName,
  GoogleFontSpec,
  ImageRef,
  Labels,
  OutlineEntry,
  OutlineInput,
  PageItem,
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
  ThemePresetName,
  UtmParameters,
} from './schema/types.js';

export { renderCatalogPreview } from './preview/preview.js';
export type { CatalogPreview } from './preview/preview.js';
