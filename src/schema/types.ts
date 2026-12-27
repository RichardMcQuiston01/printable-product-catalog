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
  /** Display string, already formatted (for example `"$24.00"`). Wins over `priceAmount`. */
  price?: string;
  /** Numeric price, formatted for you with `Intl.NumberFormat` when `price` is not set. */
  priceAmount?: number;
  /** ISO 4217 code such as `"USD"`. Defaults to the catalog's `currency`. */
  currency?: string;
  category?: string;
  /** Shows a "Scan to order" QR code that points here, apart from any links. */
  qrTarget?: string;
  /** Template for this product's page when the catalog has no `pages` list. */
  template?: string;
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

export type ThemePresetName = 'classic' | 'modern' | 'earthy' | 'bold';

export type FontPairingName =
  'system-serif' | 'system-sans' | 'editorial' | 'modern' | 'warm' | 'literary';

/** A web font family from Google Fonts. */
export interface GoogleFontSpec {
  /** Family name as listed on Google Fonts, for example `"Playfair Display"`. */
  family: string;
  /** Weights to load: 100-900 in steps of 100. Defaults to `[400, 700]`. */
  weights?: number[];
  /** Also load the italic styles. */
  italic?: boolean;
}

/**
 * Any subset of a theme. Layers apply in this order: `preset`, `fontPairing`,
 * then your own `palette` and `fonts`. Anything left unset keeps its earlier value.
 */
export interface ThemeOverrides {
  preset?: ThemePresetName;
  /** Sets heading and body fonts. Google pairings still need `googleFonts` or `fontFaces`. */
  fontPairing?: FontPairingName;
  palette?: Partial<ThemePalette>;
  fonts?: Partial<ThemeFonts>;
}

/** A heading with text, used by the `feature-columns` template. */
export interface PageItem {
  title: string;
  text?: string;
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
  /** Second line under a title (section dividers) or an intro (feature pages). */
  subtitle?: string;
  /** Headings with text for `feature-columns`. */
  items?: PageItem[];
  /** Set to `false` to leave this page out of the table of contents. */
  toc?: boolean;
}

export type BuiltInTemplateId =
  | 'cover'
  | 'product-hero'
  | 'product-detail'
  | 'product-grid'
  | 'contact'
  | 'section-divider'
  | 'feature-columns'
  | 'comparison-table'
  | 'gallery'
  | 'customization-options'
  | 'table-of-contents';

export interface Catalog {
  title: string;
  subtitle?: string;
  brand: Brand;
  theme?: ThemeOverrides;
  products: Product[];
  /**
   * Defaults to: cover, one page per product, contact. Each product page uses
   * the product's own `template`, else `productTemplate`, else `product-hero`.
   */
  pages?: PageSpec[];
  /** Template for product pages when `pages` is not set. */
  productTemplate?: string;
  /** Default ISO 4217 currency code for products that have a `priceAmount`. */
  currency?: string;
  /**
   * Adds a table of contents after the cover (more than one page if needed),
   * unless `pages` already has a `table-of-contents` page.
   */
  tableOfContents?: boolean;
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
  contents: string;
  contentsContinued: string;
  /** Hidden heading for a product grid that has no title. */
  products: string;
  price: string;
  /** Default title of a comparison table. */
  compare: string;
  included: string;
  notIncluded: string;
  /** Default title of a section divider that has none. */
  section: string;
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
  /** Limits the face to some characters, such as `"U+0000-00FF"`. */
  unicodeRange?: string;
}

/** What shows in the running header and footer of each page. */
export interface ChromeOptions {
  /** Defaults to `'none'`. `'section'` shows the latest section divider's title. */
  header?: 'none' | 'brand' | 'catalog-title' | 'section';
  /** Left side of the footer. Defaults to `'brand'`. */
  footer?: 'brand' | 'catalog-title' | 'none';
  /** Defaults to `true`. */
  pageNumbers?: boolean;
}

/** One line of the table of contents. */
export interface OutlineEntry {
  title: string;
  /** 1-based page number, counting the cover. */
  page: number;
  /** In-document link, such as `#page-4`. */
  href: string;
  /** 1 for sections and pages before the first section, 2 for pages inside a section. */
  level: 1 | 2;
}

export interface TemplateContext {
  catalog: Catalog;
  page: PageSpec;
  theme: Theme;
  labels: Labels;
  /** 1-based number of this page. */
  pageNumber: number;
  /** Title of the latest section divider at or before this page. */
  section?: string;
  /** Every table-of-contents line, for the whole catalog. */
  outline: OutlineEntry[];
  /** Set on table-of-contents pages: the lines that belong on this page. */
  outlinePart?: { entries: OutlineEntry[]; index: number; count: number };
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
  /** Reports a non-fatal problem to the caller (it appears in `warnings`). */
  warn: (message: string) => void;
}

/** The inputs available when deciding a page's table-of-contents title. */
export type OutlineInput = Pick<
  TemplateContext,
  'catalog' | 'page' | 'labels' | 'product' | 'products'
>;

/**
 * A page layout: a pure function from data to HTML for the page body.
 * Escape every string you insert, use only theme CSS variables for colors and
 * fonts, and give the page one `<h2>` (the cover uses `<h1>`).
 */
export interface PageTemplate {
  /** Which page fields the renderer must resolve before calling `render`. */
  requires?: 'product' | 'products';
  render(context: TemplateContext): string;
  /**
   * Extra CSS for this template, added once when it is used. Use theme
   * variables, and scope selectors to `.page--<template id>`.
   */
  css?: string;
  /** Set to `false` to hide the running header and footer on this page. */
  chrome?: boolean;
  /** Marks pages that start a section (their title groups the pages after them). */
  section?: boolean;
  /**
   * Title for the table of contents, or `undefined` to leave the page out.
   * Defaults to the page's `title`, else the product's name.
   */
  outlineTitle?(input: OutlineInput): string | undefined;
}
