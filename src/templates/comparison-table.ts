import type { Labels, PageTemplate, Product } from '../schema/types.js';
import { escapeHtml } from '../utils/escape.js';

const maxProducts = 5;
const maxRows = 16;

function mark(present: boolean, labels: Labels): string {
  return present
    ? `<span aria-hidden="true">✓</span><span class="sr-only">${escapeHtml(labels.included)}</span>`
    : `<span aria-hidden="true">–</span><span class="sr-only">${escapeHtml(labels.notIncluded)}</span>`;
}

/** Distinct values across products, ignoring case, in first-seen order. */
function union(lists: readonly (readonly string[])[]): string[] {
  const seen = new Map<string, string>();
  for (const value of lists.flat()) {
    const key = value.trim().toLowerCase();
    if (!seen.has(key)) seen.set(key, value.trim());
  }
  return [...seen.values()];
}

const hasValue = (values: readonly string[], wanted: string): boolean =>
  values.some((value) => value.trim().toLowerCase() === wanted.toLowerCase());

/** Side-by-side table: price, category, features, and customization options. */
export const comparisonTable: PageTemplate = {
  requires: 'products',
  outlineTitle: ({ page, labels }) => page.title ?? labels.compare,
  render({ page, products, labels, warn }) {
    let shown: Product[] = products;
    if (products.length < 2) {
      warn(
        'A "comparison-table" page works best with at least two products in "productIds".'
      );
    }
    if (products.length > maxProducts) {
      warn(
        `A "comparison-table" page lists ${products.length} products; only the first ${maxProducts} fit across the page.`
      );
      shown = products.slice(0, maxProducts);
    }

    const head = shown
      .map((product) => {
        const image = product.images[0];
        const thumb =
          image === undefined
            ? ''
            : `<img class="compare__thumb" src="${escapeHtml(image.src)}" alt="">`;
        return `<th scope="col">${thumb}<span>${escapeHtml(product.name)}</span></th>`;
      })
      .join('');

    const rows: string[] = [];
    const addRow = (label: string, cells: string[]): void => {
      rows.push(
        `<tr><th scope="row">${escapeHtml(label)}</th>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`
      );
    };

    if (shown.some((product) => product.price !== undefined)) {
      addRow(
        labels.price,
        shown.map((product) =>
          product.price === undefined ? '–' : escapeHtml(product.price)
        )
      );
    }
    if (shown.some((product) => product.category !== undefined)) {
      addRow(
        'Category',
        shown.map((product) =>
          product.category === undefined ? '–' : escapeHtml(product.category)
        )
      );
    }
    const features = union(shown.map((product) => product.features));
    const options = union(
      shown.map((product) =>
        product.customizations.map((option) => option.name)
      )
    );
    const budget = Math.max(0, maxRows - rows.length);
    const featureRows = features.slice(0, budget);
    const optionRows = options.slice(
      0,
      Math.max(0, budget - featureRows.length)
    );
    if (
      features.length + options.length >
      featureRows.length + optionRows.length
    ) {
      warn(
        `A "comparison-table" page has more than ${maxRows} rows; extra features and options were left out.`
      );
    }
    for (const feature of featureRows) {
      addRow(
        feature,
        shown.map((product) =>
          mark(hasValue(product.features, feature), labels)
        )
      );
    }
    for (const option of optionRows) {
      addRow(
        option,
        shown.map((product) =>
          mark(
            hasValue(
              product.customizations.map((entry) => entry.name),
              option
            ),
            labels
          )
        )
      );
    }

    const title = page.title ?? labels.compare;
    return `<h2 class="compare__title">${escapeHtml(title)}</h2>
<table class="compare"><caption class="sr-only">${escapeHtml(title)}</caption><thead><tr><td></td>${head}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
  },
  css: `
.compare__title { font-size: 22pt; border-bottom: 3px solid var(--color-accent); padding-bottom: 0.12in; }
.compare { width: 100%; border-collapse: collapse; font-size: 10pt; }
.compare thead th { vertical-align: bottom; text-align: center; padding: 0.08in 0.06in; font-family: var(--font-heading); color: var(--color-primary); }
.compare__thumb { display: block; width: 100%; height: 0.9in; object-fit: cover; margin-bottom: 0.06in; background: var(--color-surface); }
.compare tbody th { text-align: start; font-weight: 600; padding: 0.06in 0.08in; width: 28%; }
.compare td { text-align: center; padding: 0.06in; }
.compare tbody tr { break-inside: avoid; border-bottom: 1px solid var(--color-surface); }
.compare tbody tr:nth-child(odd) { background: var(--color-surface); }
`,
};
