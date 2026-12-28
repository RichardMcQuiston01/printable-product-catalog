import type { PageTemplate } from '../schema/types.js';
import { escapeHtml } from '../utils/escape.js';

const maxOptions = 6;

/** Every customization option of one product as a card of choices. */
export const customizationOptionsPage: PageTemplate = {
  requires: 'product',
  outlineTitle: ({ page, labels, product }) =>
    page.title ??
    (product === undefined
      ? labels.customizationOptions
      : `${product.name}: ${labels.customizationOptions}`),
  render({ product, page, labels, warn }) {
    if (product === undefined) return '';
    if (product.customizations.length === 0) {
      warn(
        `Product "${product.name}" has no customization options for its "customization-options" page.`
      );
    }
    if (product.customizations.length > maxOptions) {
      warn(
        `Product "${product.name}" has ${product.customizations.length} customization options; only the first ${maxOptions} fit on the page.`
      );
    }
    const cards = product.customizations
      .slice(0, maxOptions)
      .map((option) => {
        const chips = option.choices
          .map((choice) => `<li>${escapeHtml(choice)}</li>`)
          .join('');
        const note =
          option.description === undefined
            ? ''
            : `<p class="options__note">${escapeHtml(option.description)}</p>`;
        return `<article class="options__card"><h3>${escapeHtml(option.name)}</h3><ul class="chips">${chips}</ul>${note}</article>`;
      })
      .join('');
    return `<header class="options__header"><h2>${escapeHtml(page.title ?? labels.customizationOptions)}</h2><p class="options__product">${escapeHtml(product.name)}</p></header>
<div class="options__grid">${cards}</div>`;
  },
  css: `
.options__header { border-bottom: 3px solid var(--color-accent); padding-bottom: 0.12in; }
.page--customization-options h2 { font-size: 24pt; }
.options__product { margin: 0.06in 0 0; color: var(--color-muted-text); font-size: 12pt; }
.options__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.2in; align-content: start; }
.options__card { break-inside: avoid; background: var(--color-surface); padding: 0.16in; border-inline-start: 0.06in solid var(--color-accent); }
.options__card h3 { font-size: 12pt; margin-bottom: 0.08in; }
.chips { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.06in; }
.chips li { border: 1px solid var(--color-secondary); border-radius: 999px; padding: 0.02in 0.12in; font-size: 9.5pt; background: var(--color-background); }
.options__note { margin: 0.1in 0 0; font-size: 9.5pt; color: var(--color-muted-text); }
`,
};
