import type { PageTemplate } from '../schema/types.js';
import { escapeHtml } from '../utils/escape.js';

/** A full-bleed page that opens a group of products and titles the pages after it. */
export const sectionDivider: PageTemplate = {
  section: true,
  chrome: false,
  outlineTitle: ({ page, labels }) => page.title ?? labels.section,
  render({ page, labels }) {
    const subtitle =
      page.subtitle === undefined
        ? ''
        : `<p class="divider__subtitle">${escapeHtml(page.subtitle)}</p>`;
    return `<div class="divider__body"><h2 class="divider__title">${escapeHtml(page.title ?? labels.section)}</h2>${subtitle}</div>`;
  },
  css: `
.page--section-divider { padding: 0; background: var(--color-primary); color: var(--color-on-primary); justify-content: center; }
.divider__body { margin: 0 var(--page-padding); padding-inline-start: 0.3in; border-inline-start: 0.12in solid var(--color-accent); }
.page--section-divider h2 { color: var(--color-on-primary); font-size: 36pt; }
.divider__subtitle { font-size: 15pt; margin: 0.2in 0 0; opacity: 0.92; }
`,
};
