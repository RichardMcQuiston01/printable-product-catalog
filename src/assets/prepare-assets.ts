import { err, ok, type Result } from '../result.js';
import type { Catalog, FontFaceSpec } from '../schema/types.js';
import { checkFontFaceFields } from '../render/font-faces.js';
import { validateCatalog } from '../validate/validate-catalog.js';

import {
  resolveAsset,
  type AssetSourceOptions,
  type ResolvedAsset,
} from './resolve-asset.js';

export interface ResolvedFont {
  face: FontFaceSpec;
  asset: ResolvedAsset;
}

export interface PreparedAssets {
  /** The validated catalog, with its original image `src` values. */
  catalog: Catalog;
  /** Successfully loaded images by their original `src`. */
  images: Map<string, ResolvedAsset>;
  fonts: ResolvedFont[];
}

const concurrency = 6;

async function mapWithLimit<T, R>(
  items: readonly T[],
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array<R>(items.length);
  let next = 0;
  const runners = Array.from(
    { length: Math.min(concurrency, items.length) },
    async () => {
      while (next < items.length) {
        const index = next;
        next += 1;
        results[index] = await worker(items[index] as T);
      }
    }
  );
  await Promise.all(runners);
  return results;
}

export function catalogImageSources(catalog: Catalog): string[] {
  const sources = [
    ...(catalog.brand.logo === undefined ? [] : [catalog.brand.logo.src]),
    ...catalog.products.flatMap((product) =>
      product.images.map((image) => image.src)
    ),
  ];
  return [...new Set(sources)];
}

/** Returns a copy of the catalog with every image `src` passed through `mapSrc`. */
export function mapCatalogImages(
  catalog: Catalog,
  mapSrc: (src: string) => string
): Catalog {
  const { logo } = catalog.brand;
  return {
    ...catalog,
    brand: {
      ...catalog.brand,
      ...(logo !== undefined && { logo: { ...logo, src: mapSrc(logo.src) } }),
    },
    products: catalog.products.map((product) => ({
      ...product,
      images: product.images.map((image) => ({
        ...image,
        src: mapSrc(image.src),
      })),
    })),
  };
}

/**
 * Validates the catalog and loads every image and font once. Files that cannot
 * be loaded become warnings, so one bad image does not fail the export.
 */
export async function prepareAssets(
  input: unknown,
  options: AssetSourceOptions & { fontFaces?: FontFaceSpec[] }
): Promise<Result<PreparedAssets>> {
  const validated = validateCatalog(input);
  if (!validated.ok) return validated;
  const warnings = [...validated.warnings];
  const catalog = validated.value;

  const faces = options.fontFaces ?? [];
  for (const [index, face] of faces.entries()) {
    const problem = checkFontFaceFields(face, `options.fontFaces[${index}]`);
    if (problem !== undefined) return err(problem, warnings);
  }

  const images = new Map<string, ResolvedAsset>();
  await mapWithLimit(catalogImageSources(catalog), async (src) => {
    const resolved = await resolveAsset(src, 'image', options);
    if (resolved.ok) {
      images.set(src, resolved.value);
    } else {
      warnings.push(
        `Image "${src.slice(0, 80)}" was not embedded and keeps its original address: ${resolved.error.message}`
      );
    }
  });

  const fonts: ResolvedFont[] = [];
  const loadedFonts = await mapWithLimit(faces, async (face) => ({
    face,
    resolved: await resolveAsset(face.src, 'font', options),
  }));
  for (const { face, resolved } of loadedFonts) {
    if (resolved.ok) {
      fonts.push({ face, asset: resolved.value });
    } else {
      warnings.push(
        `Font "${face.family}" was skipped: ${resolved.error.message}`
      );
    }
  }

  return ok({ catalog, images, fonts }, warnings);
}
