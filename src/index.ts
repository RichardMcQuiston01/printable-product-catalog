export { err, ok } from './result.js';
export type { CatalogError, Result } from './result.js';

export { renderCatalogHtml } from './render/render-catalog.js';
export type { RenderOptions } from './render/render-catalog.js';
export { validateCatalog } from './validate/validate-catalog.js';
export { defaultTheme, resolveTheme, themeToCss } from './theme/theme.js';

export type {
  Brand,
  BrandContact,
  BuiltInTemplateId,
  Catalog,
  CustomizationOption,
  ImageRef,
  Labels,
  PageSize,
  PageSpec,
  PageTemplate,
  Product,
  ProductLink,
  TemplateContext,
  Theme,
  ThemeFonts,
  ThemeOverrides,
  ThemePalette,
} from './schema/types.js';
