import { err, ok, type CatalogError, type Result } from '../result.js';
import type {
  Brand,
  BrandContact,
  Catalog,
  CustomizationOption,
  ImageRef,
  PageItem,
  PageSpec,
  Product,
  ProductLink,
} from '../schema/types.js';
import { isSafeImageSrc, isSafeLinkUrl } from '../utils/url.js';

import {
  addError,
  addWarning,
  createIssues,
  isJsonObject,
  readArray,
  readString,
  type Issues,
  type JsonObject,
} from './issues.js';
import { validateThemeOverrides } from './validate-theme.js';

const productIdPattern = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function readImage(
  value: unknown,
  path: string,
  issues: Issues,
  fallbackAlt: string
): ImageRef | undefined {
  if (!isJsonObject(value)) {
    addWarning(
      issues,
      path,
      'image must be an object with "src" and "alt"; skipped.'
    );
    return undefined;
  }
  const src = readString(value, 'src', path, createIssues(), true);
  if (src === undefined || !isSafeImageSrc(src)) {
    addWarning(
      issues,
      `${path}.src`,
      'image source is missing or not an http(s) URL, relative path, or data:image URI; image skipped.'
    );
    return undefined;
  }
  let alt = readString(value, 'alt', path, createIssues(), false);
  if (alt === undefined) {
    addWarning(
      issues,
      `${path}.alt`,
      `alt text is missing; using "${fallbackAlt}". Add descriptive alt text for accessibility.`
    );
    alt = fallbackAlt;
  }
  return { src, alt };
}

function readLink(
  entry: unknown,
  path: string,
  issues: Issues
): ProductLink | undefined {
  if (!isJsonObject(entry)) {
    addWarning(
      issues,
      path,
      'link must be an object with "label" and "url"; skipped.'
    );
    return undefined;
  }
  const label = readString(entry, 'label', path, createIssues(), true);
  const url = readString(entry, 'url', path, createIssues(), true);
  if (label === undefined || url === undefined || !isSafeLinkUrl(url)) {
    addWarning(
      issues,
      path,
      'link needs a "label" and an http(s), mailto, tel, or relative "url"; skipped.'
    );
    return undefined;
  }
  const qr = entry['qr'];
  if (qr !== undefined && typeof qr !== 'boolean') {
    addWarning(issues, `${path}.qr`, '"qr" must be true or false; ignored.');
  }
  return { label, url, ...(qr === true && { qr }) };
}

function readLinks(
  raw: unknown[],
  path: string,
  issues: Issues
): ProductLink[] {
  const links: ProductLink[] = [];
  raw.forEach((entry, index) => {
    const link = readLink(entry, `${path}[${index}]`, issues);
    if (link !== undefined) links.push(link);
  });
  return links;
}

function readCustomizations(
  raw: unknown[],
  path: string,
  issues: Issues
): CustomizationOption[] {
  const options: CustomizationOption[] = [];
  raw.forEach((entry, index) => {
    const optionPath = `${path}[${index}]`;
    if (!isJsonObject(entry)) {
      addWarning(
        issues,
        optionPath,
        'option must be an object with "name" and "choices"; skipped.'
      );
      return;
    }
    const name = readString(entry, 'name', optionPath, createIssues(), true);
    const choices = readArray(entry, 'choices', optionPath, createIssues())
      .filter(
        (choice): choice is string =>
          typeof choice === 'string' && choice.trim() !== ''
      )
      .map((choice) => choice.trim());
    if (name === undefined || choices.length === 0) {
      addWarning(
        issues,
        optionPath,
        'option needs a "name" and at least one string in "choices"; skipped.'
      );
      return;
    }
    const description = readString(
      entry,
      'description',
      optionPath,
      issues,
      false
    );
    options.push({
      name,
      choices,
      ...(description !== undefined && { description }),
    });
  });
  return options;
}

function readPriceAmount(
  raw: JsonObject,
  path: string,
  issues: Issues
): number | undefined {
  const value = raw['priceAmount'];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    addError(
      issues,
      'invalid-type',
      `${path}.priceAmount`,
      `"${path}.priceAmount" must be a number of 0 or more (use "price" for text such as "From $5").`
    );
    return undefined;
  }
  return value;
}

/** Reads an ISO 4217 code such as "USD" (upper-cased); anything else is an error. */
function readCurrency(
  raw: JsonObject,
  path: string,
  issues: Issues
): string | undefined {
  const value = readString(raw, 'currency', path, issues, false);
  if (value === undefined) return undefined;
  const code = value.toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) {
    addError(
      issues,
      'invalid-currency',
      path === '' ? 'currency' : `${path}.currency`,
      `"${path === '' ? 'currency' : `${path}.currency`}" must be a 3-letter ISO 4217 code such as "USD" or "EUR" but was "${value}".`
    );
    return undefined;
  }
  return code;
}

function readProduct(
  raw: unknown,
  index: number,
  issues: Issues
): Product | undefined {
  const path = `products[${index}]`;
  if (!isJsonObject(raw)) {
    addError(issues, 'invalid-type', path, `"${path}" must be an object.`);
    return undefined;
  }

  const id = readString(raw, 'id', path, issues, true);
  const name = readString(raw, 'name', path, issues, true);
  if (id !== undefined && !productIdPattern.test(id)) {
    addError(
      issues,
      'invalid-id',
      `${path}.id`,
      `"${path}.id" ("${id}") may only contain letters, digits, ".", "_" and "-", and must start with a letter or digit.`
    );
  }
  if (id === undefined || name === undefined) return undefined;

  const description = readString(raw, 'description', path, issues, false);
  if (description === undefined) {
    addWarning(
      issues,
      `${path}.description`,
      `product "${name}" has no description.`
    );
  }

  const images: ImageRef[] = [];
  readArray(raw, 'images', path, issues).forEach((entry, imageIndex) => {
    const image = readImage(
      entry,
      `${path}.images[${imageIndex}]`,
      issues,
      name
    );
    if (image !== undefined) images.push(image);
  });
  if (images.length === 0) {
    addWarning(
      issues,
      `${path}.images`,
      `product "${name}" has no usable image; a placeholder will be shown.`
    );
  }

  const features = readArray(raw, 'features', path, issues)
    .filter(
      (feature): feature is string =>
        typeof feature === 'string' && feature.trim() !== ''
    )
    .map((feature) => feature.trim());

  const sku = readString(raw, 'sku', path, issues, false);
  const price = readString(raw, 'price', path, issues, false);
  const category = readString(raw, 'category', path, issues, false);
  const priceAmount = readPriceAmount(raw, path, issues);
  const currency = readCurrency(raw, path, issues);
  const template = readString(raw, 'template', path, issues, false);
  let qrTarget = readString(raw, 'qrTarget', path, issues, false);
  if (qrTarget !== undefined && !isSafeLinkUrl(qrTarget)) {
    addWarning(
      issues,
      `${path}.qrTarget`,
      'QR target must be an http(s), mailto, tel, or relative URL; ignored.'
    );
    qrTarget = undefined;
  }

  return {
    id,
    name,
    images,
    features,
    customizations: readCustomizations(
      readArray(raw, 'customizations', path, issues),
      `${path}.customizations`,
      issues
    ),
    links: readLinks(
      readArray(raw, 'links', path, issues),
      `${path}.links`,
      issues
    ),
    ...(description !== undefined && { description }),
    ...(sku !== undefined && { sku }),
    ...(price !== undefined && { price }),
    ...(category !== undefined && { category }),
    ...(priceAmount !== undefined && { priceAmount }),
    ...(currency !== undefined && { currency }),
    ...(template !== undefined && { template }),
    ...(qrTarget !== undefined && { qrTarget }),
  };
}

function readBrand(raw: unknown, issues: Issues): Brand | undefined {
  if (!isJsonObject(raw)) {
    addError(
      issues,
      'missing-field',
      'brand',
      '"brand" is required and must be an object with at least a "name".'
    );
    return undefined;
  }
  const name = readString(raw, 'name', 'brand', issues, true);
  const tagline = readString(raw, 'tagline', 'brand', issues, false);
  const logo =
    raw['logo'] === undefined
      ? undefined
      : readImage(raw['logo'], 'brand.logo', issues, `${name ?? 'Brand'} logo`);

  let contact: BrandContact | undefined;
  if (isJsonObject(raw['contact'])) {
    const source: JsonObject = raw['contact'];
    const email = readString(source, 'email', 'brand.contact', issues, false);
    const phone = readString(source, 'phone', 'brand.contact', issues, false);
    const address = readString(
      source,
      'address',
      'brand.contact',
      issues,
      false
    );
    let website = readString(source, 'website', 'brand.contact', issues, false);
    if (website !== undefined && !isSafeLinkUrl(website)) {
      addWarning(
        issues,
        'brand.contact.website',
        'website must be an http(s) or relative URL; ignored.'
      );
      website = undefined;
    }
    contact = {
      ...(email !== undefined && { email }),
      ...(phone !== undefined && { phone }),
      ...(website !== undefined && { website }),
      ...(address !== undefined && { address }),
    };
  }

  if (name === undefined) return undefined;
  return {
    name,
    ...(logo !== undefined && { logo }),
    ...(tagline !== undefined && { tagline }),
    ...(contact !== undefined && { contact }),
  };
}

function readPageItems(raw: unknown, path: string, issues: Issues): PageItem[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    addError(issues, 'invalid-type', path, `"${path}" must be an array.`);
    return [];
  }
  const items: PageItem[] = [];
  raw.forEach((entry, index) => {
    const itemPath = `${path}[${index}]`;
    if (!isJsonObject(entry)) {
      addError(
        issues,
        'invalid-type',
        itemPath,
        `"${itemPath}" must be an object with a "title".`
      );
      return;
    }
    const title = readString(entry, 'title', itemPath, issues, true);
    const text = readString(entry, 'text', itemPath, issues, false);
    if (title === undefined) return;
    items.push({ title, ...(text !== undefined && { text }) });
  });
  return items;
}

function readPages(
  raw: unknown[],
  productIds: ReadonlySet<string>,
  issues: Issues
): PageSpec[] {
  const pages: PageSpec[] = [];
  raw.forEach((entry, index) => {
    const path = `pages[${index}]`;
    if (!isJsonObject(entry)) {
      addError(
        issues,
        'invalid-type',
        path,
        `"${path}" must be an object with a "template".`
      );
      return;
    }
    const template = readString(entry, 'template', path, issues, true);
    const productId = readString(entry, 'productId', path, issues, false);
    const title = readString(entry, 'title', path, issues, false);
    const subtitle = readString(entry, 'subtitle', path, issues, false);
    const items = readPageItems(entry['items'], `${path}.items`, issues);
    const tocFlag = entry['toc'];
    if (tocFlag !== undefined && typeof tocFlag !== 'boolean') {
      addError(
        issues,
        'invalid-type',
        `${path}.toc`,
        `"${path}.toc" must be true or false.`
      );
    }
    const listedIds = readArray(entry, 'productIds', path, issues).filter(
      (id): id is string => typeof id === 'string'
    );
    for (const id of [
      ...(productId !== undefined ? [productId] : []),
      ...listedIds,
    ]) {
      if (!productIds.has(id)) {
        addError(
          issues,
          'unknown-product',
          path,
          `"${path}" refers to product "${id}", which is not in "products". Known ids: ${[...productIds].join(', ') || '(none)'}.`
        );
      }
    }
    if (template === undefined) return;
    pages.push({
      template,
      ...(productId !== undefined && { productId }),
      ...(listedIds.length > 0 && { productIds: listedIds }),
      ...(title !== undefined && { title }),
      ...(subtitle !== undefined && { subtitle }),
      ...(items.length > 0 && { items }),
      ...(typeof tocFlag === 'boolean' && { toc: tocFlag }),
    });
  });
  return pages;
}

/**
 * Validates untrusted catalog data and returns a normalized copy.
 * Fatal problems return an error listing all of them in `details`; everything
 * recoverable (missing image, bad link) becomes a warning with a fallback.
 */
export function validateCatalog(input: unknown): Result<Catalog> {
  const issues = createIssues();

  if (!isJsonObject(input)) {
    return err({
      code: 'invalid-catalog',
      message:
        'The catalog must be an object with "title", "brand", and "products".',
    });
  }

  const title = readString(input, 'title', '', issues, true);
  const subtitle = readString(input, 'subtitle', '', issues, false);
  const brand = readBrand(input['brand'], issues);
  const theme = validateThemeOverrides(input['theme'], 'theme', issues);

  const seenIds = new Set<string>();
  const products: Product[] = [];
  const rawProducts = input['products'];
  if (!Array.isArray(rawProducts)) {
    addError(
      issues,
      'missing-field',
      'products',
      '"products" is required and must be an array.'
    );
  } else {
    rawProducts.forEach((rawProduct, index) => {
      const product = readProduct(rawProduct, index, issues);
      if (product === undefined) return;
      if (seenIds.has(product.id)) {
        addError(
          issues,
          'duplicate-id',
          `products[${index}].id`,
          `Product id "${product.id}" is used more than once. Ids must be unique.`
        );
        return;
      }
      seenIds.add(product.id);
      products.push(product);
    });
  }

  const pages = readPages(
    readArray(input, 'pages', '', issues),
    seenIds,
    issues
  );
  const productTemplate = readString(
    input,
    'productTemplate',
    '',
    issues,
    false
  );
  const currency = readCurrency(input, '', issues);
  const tocFlag = input['tableOfContents'];
  if (tocFlag !== undefined && typeof tocFlag !== 'boolean') {
    addError(
      issues,
      'invalid-type',
      'tableOfContents',
      '"tableOfContents" must be true or false.'
    );
  }
  const link =
    input['link'] === undefined
      ? undefined
      : readLink(input['link'], 'link', issues);

  if (issues.errors.length > 0 || title === undefined || brand === undefined) {
    const details: CatalogError[] = issues.errors;
    const first = details[0];
    return err(
      {
        code: 'invalid-catalog',
        message: `The catalog has ${details.length} problem${details.length === 1 ? '' : 's'}. First: ${first?.message ?? 'unknown'}`,
        details,
      },
      issues.warnings
    );
  }

  return ok(
    {
      title,
      brand,
      products,
      ...(subtitle !== undefined && { subtitle }),
      ...(theme !== undefined && { theme }),
      ...(pages.length > 0 && { pages }),
      ...(productTemplate !== undefined && { productTemplate }),
      ...(currency !== undefined && { currency }),
      ...(typeof tocFlag === 'boolean' && { tableOfContents: tocFlag }),
      ...(link !== undefined && { link }),
    },
    issues.warnings
  );
}
