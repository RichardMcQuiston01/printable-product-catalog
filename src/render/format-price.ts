import type { Catalog, Product } from '../schema/types.js';

function formatAmount(
  product: Product,
  currency: string | undefined,
  locale: string,
  warnings: string[]
): string {
  const { priceAmount } = product;
  if (priceAmount === undefined) return '';
  try {
    return new Intl.NumberFormat(
      locale,
      currency === undefined ? {} : { style: 'currency', currency }
    ).format(priceAmount);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    warnings.push(
      `Product "${product.name}": could not format its price for locale "${locale}"${currency === undefined ? '' : ` and currency "${currency}"`} (${reason}); showing the plain number. Check "options.locale" and "currency".`
    );
    return String(priceAmount);
  }
}

/**
 * Fills in `price` from `priceAmount` using `Intl.NumberFormat`, so templates
 * only ever deal with display strings. A `price` you wrote yourself always wins.
 */
export function applyPriceFormatting(
  catalog: Catalog,
  locale: string,
  warnings: string[]
): Catalog {
  if (
    !catalog.products.some(
      (product) =>
        product.price === undefined && product.priceAmount !== undefined
    )
  ) {
    return catalog;
  }
  return {
    ...catalog,
    products: catalog.products.map((product) => {
      if (product.price !== undefined || product.priceAmount === undefined) {
        return product;
      }
      const currency = product.currency ?? catalog.currency;
      if (currency === undefined) {
        warnings.push(
          `Product "${product.name}" has "priceAmount" but no "currency" (set it on the product or the catalog); showing a plain number.`
        );
      }
      return {
        ...product,
        price: formatAmount(product, currency, locale, warnings),
      };
    }),
  };
}
