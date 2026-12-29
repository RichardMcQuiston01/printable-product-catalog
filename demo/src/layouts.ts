import type {
  Catalog,
  PageSpec,
} from '@richardmcquiston01/create-printable-catalog/browser';

export type LayoutId = 'showcase' | 'grid' | 'hero' | 'detail';

export const layoutLabels: Readonly<Record<LayoutId, string>> = {
  showcase: 'Full showcase (every template)',
  grid: 'Product grid',
  hero: 'One hero page per product',
  detail: 'One detail page per product',
};

/**
 * Replaces the catalog's pages for the chosen layout. The showcase keeps the
 * catalog's own pages so every built-in template is on display.
 */
export function applyLayout(catalog: Catalog, layoutId: LayoutId): Catalog {
  if (layoutId === 'showcase') return catalog;
  const productIds = catalog.products.map((product) => product.id);
  const middle: PageSpec[] =
    layoutId === 'grid'
      ? [{ template: 'product-grid', title: 'The collection', productIds }]
      : productIds.map((productId) => ({
          template: layoutId === 'hero' ? 'product-hero' : 'product-detail',
          productId,
        }));
  return {
    ...catalog,
    pages: [{ template: 'cover' }, ...middle, { template: 'contact' }],
  };
}
