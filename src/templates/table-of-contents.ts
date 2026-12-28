import type { PageTemplate } from '../schema/types.js';
import { escapeHtml } from '../utils/escape.js';

/** Entries per page; the renderer splits longer outlines over several pages. */
export const entriesPerContentsPage = 20;

/** Lists page titles with links and page numbers. Added by `tableOfContents: true`. */
export const tableOfContents: PageTemplate = {
  outlineTitle: () => undefined,
  render({ page, labels, outlinePart }) {
    const entries = outlinePart?.entries ?? [];
    const continued =
      outlinePart !== undefined && outlinePart.index > 0
        ? ` ${labels.contentsContinued}`
        : '';
    const title = `${page.title ?? labels.contents}${continued}`;
    const items = entries
      .map(
        (entry) =>
          `<li class="toc__item toc__item--level${entry.level}"><a href="${escapeHtml(entry.href)}"><span class="toc__title">${escapeHtml(entry.title)}</span><span class="toc__leader" aria-hidden="true"></span><span class="toc__page">${entry.page}</span></a></li>`
      )
      .join('');
    return `<h2 class="toc__heading">${escapeHtml(title)}</h2>
<nav aria-label="${escapeHtml(page.title ?? labels.contents)}"><ol class="toc">${items}</ol></nav>`;
  },
  css: `
.toc__heading { font-size: 26pt; border-bottom: 3px solid var(--color-accent); padding-bottom: 0.12in; }
.toc { list-style: none; margin: 0; padding: 0; }
.toc__item a { display: flex; align-items: baseline; gap: 0.08in; padding: 0.07in 0; color: var(--color-text); text-decoration: none; }
.toc__item--level1 a { font-weight: 700; font-family: var(--font-heading); color: var(--color-primary); font-size: 12.5pt; }
.toc__item--level2 a { padding-inline-start: 0.3in; font-size: 11pt; }
.toc__leader { flex: 1; border-bottom: 1px dotted var(--color-muted-text); transform: translateY(-0.04em); }
.toc__page { font-variant-numeric: tabular-nums; color: var(--color-muted-text); }
`,
};
