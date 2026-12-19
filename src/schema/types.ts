/** Data model for a catalog. All shapes are plain, JSON-serializable data. */

export interface ImageRef {
  /** `https:`/`http:` URL, relative path, or `data:image/*` URI. */
  src: string;
  /** Describes the image for screen readers and when it fails to load. */
  alt: string;
}

export interface BrandContact {
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
}

export interface Brand {
  name: string;
  logo?: ImageRef;
  tagline?: string;
  contact?: BrandContact;
}

export interface CustomizationOption {
  name: string;
  choices: string[];
  description?: string;
}

export interface ProductLink {
  label: string;
  url: string;
  /** Also show a QR code for this link (useful on printed pages). */
  qr?: boolean;
}

export interface Product {
  /** Unique, URL-safe identifier. Pages refer to products by this id. */
  id: string;
  name: string;
  description?: string;
  images: ImageRef[];
  features: string[];
  customizations: CustomizationOption[];
  links: ProductLink[];
  sku?: string;
  /** Display string, already formatted (for example `"$24.00"`). */
  price?: string;
  category?: string;
  /** Shows a "Scan to order" QR code that points here, apart from any links. */
  qrTarget?: string;
}

export interface ThemePalette {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  mutedText: string;
  /** Text color used on top of `primary`. */
  onPrimary: string;
}

export interface ThemeFonts {
  /** CSS `font-family` stack for headings. */
  heading: string;
  /** CSS `font-family` stack for body text. */
  body: string;
}

export interface Theme {
  palette: ThemePalette;
  fonts: ThemeFonts;
}

/** Any subset of a theme; unspecified values fall back to the default theme. */
export interface ThemeOverrides {
  palette?: Partial<ThemePalette>;
  fonts?: Partial<ThemeFonts>;
}

/** One page of the catalog. */
export interface PageSpec {
  /** Template id: a built-in (see {@link BuiltInTemplateId}) or a custom one. */
  template: string;
  /** Required by single-product templates. */
  productId?: string;
  /** Required by multi-product templates. */
  productIds?: string[];
  title?: string;
}

export type BuiltInTemplateId =
  'cover' | 'product-hero' | 'product-detail' | 'product-grid' | 'contact';

export interface Catalog {
  title: string;
  subtitle?: string;
  brand: Brand;
  theme?: ThemeOverrides;
  products: Product[];
  /** Defaults to: cover, one `product-hero` per product, contact. */
  pages?: PageSpec[];
  /** Where the live version lives; shown on the cover and contact page. */
  link?: ProductLink;
}

/** Text shown by built-in templates. Override to localize. */
export interface Labels {
  features: string;
  customizationOptions: string;
  whereToBuy: string;
  sku: string;
  contact: string;
  page: string;
  noImage: string;
  scanToOrder: string;
  scanToView: string;
}

export type QrErrorCorrection = 'L' | 'M' | 'Q' | 'H';

export interface QrOptions {
  /** Printed width and height in millimetres, 10-80. Defaults to 24. */
  sizeMm?: number;
  /** Damage tolerance. Higher levels make denser codes. Defaults to `'M'`. */
  errorCorrection?: QrErrorCorrection;
  /** Module color. Defaults to the theme's primary color. */
  dark?: string;
  /** Background color. Defaults to the theme's background color. */
  light?: string;
}

/** Tracking parameters added to http(s) links and QR codes. Existing `utm_*` values are kept. */
export interface UtmParameters {
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
}

export type PageSize = 'letter' | 'a4';

/** A web font to embed. */
export interface FontFaceSpec {
  /** Name to use in theme font stacks, for example `"Playfair Display"`. */
  family: string;
  /**
   * In render options: the font URL (https, relative, or `data:font/*`).
   * In export options: where to read the font from (path, URL, or data URI).
   */
  src: string;
  /** `"400"`, `"700"`, `"normal"`, `"bold"`, or a range like `"100 900"`. */
  weight?: string;
  style?: 'normal' | 'italic' | 'oblique';
}

export interface TemplateContext {
  catalog: Catalog;
  page: PageSpec;
  theme: Theme;
  labels: Labels;
  /** Set for templates that declare `requires: 'product'`. */
  product?: Product;
  /** Set for templates that declare `requires: 'products'`. */
  products: Product[];
  /** Returns a page URL for a product, when the renderer was given one. */
  productHref?: (productId: string) => string | undefined;
  /** Adds the configured UTM parameters to a link. Use it for every `href`. */
  trackUrl: (url: string) => string;
  /**
   * Returns a `<figure>` with a QR code for `url` (tracked the same way as
   * `trackUrl`), or an empty string, with a warning, if one cannot be made.
   */
  qrCode: (url: string, caption?: string) => string;
}

/** A page layout: a pure function from data to HTML for the page body. */
export interface PageTemplate {
  /** Which page fields the renderer must resolve before calling `render`. */
  requires?: 'product' | 'products';
  render(context: TemplateContext): string;
}
