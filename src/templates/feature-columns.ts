import type { PageTemplate } from '../schema/types.js';
import { escapeHtml } from '../utils/escape.js';

const maxItems = 12;

/** Headings with short text in two columns: why choose us, how ordering works, and so on. */
export const featureColumns: PageTemplate = {
  outlineTitle: ({ page, labels }) => page.title ?? labels.features,
  render({ page, labels, warn }) {
    const all = page.items ?? [];
    if (all.length === 0) {
      warn(
        'A "feature-columns" page has no "items"; it will show only its title.'
      );
    }
    if (all.length > maxItems) {
      warn(
        `A "feature-columns" page lists ${all.length} items; only the first ${maxItems} fit on the page.`
      );
    }
    const items = all
      .slice(0, maxItems)
      .map(
        (item) =>
          `<li class="columns__item"><h3>${escapeHtml(item.title)}</h3>${item.text === undefined ? '' : `<p>${escapeHtml(item.text)}</p>`}</li>`
      )
      .join('');
    const intro =
      page.subtitle === undefined
        ? ''
        : `<p class="columns__intro">${escapeHtml(page.subtitle)}</p>`;
    return `<header class="columns__header"><h2>${escapeHtml(page.title ?? labels.features)}</h2>${intro}</header>
<ul class="columns">${items}</ul>`;
  },
  css: `
.columns__header { border-bottom: 3px solid var(--color-accent); padding-bottom: 0.12in; }
.page--feature-columns h2 { font-size: 24pt; }
.columns__intro { margin: 0.1in 0 0; color: var(--color-muted-text); font-size: 12pt; }
.columns { list-style: none; margin: 0; padding: 0; columns: 2; column-gap: 0.35in; }
.columns__item { break-inside: avoid; margin-bottom: 0.22in; }
.columns__item h3 { font-size: 13pt; margin-bottom: 0.05in; }
.columns__item p { margin: 0; font-size: 10.5pt; }
`,
};
