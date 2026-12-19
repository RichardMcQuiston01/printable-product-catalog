import type { Catalog, ChromeOptions, Labels } from '../schema/types.js';
import { escapeHtml } from '../utils/escape.js';

export interface ChromeInput {
  chrome: ChromeOptions | undefined;
  catalog: Catalog;
  labels: Labels;
  pageNumber: number;
  section: string | undefined;
}

/**
 * Running header and footer. They repeat information the page already has, so
 * they are hidden from screen readers.
 */
export function renderChrome(input: ChromeInput): {
  header: string;
  footer: string;
} {
  const { chrome, catalog, labels, pageNumber, section } = input;
  const headerText = ((): string | undefined => {
    switch (chrome?.header ?? 'none') {
      case 'brand':
        return catalog.brand.name;
      case 'catalog-title':
        return catalog.title;
      case 'section':
        return section;
      default:
        return undefined;
    }
  })();
  const footerText = ((): string | undefined => {
    switch (chrome?.footer ?? 'brand') {
      case 'brand':
        return catalog.brand.name;
      case 'catalog-title':
        return catalog.title;
      default:
        return undefined;
    }
  })();
  const number =
    chrome?.pageNumbers === false ? undefined : `${labels.page} ${pageNumber}`;

  const header =
    headerText === undefined
      ? ''
      : `<div class="page__header" aria-hidden="true">${escapeHtml(headerText)}</div>`;
  const footer =
    footerText === undefined && number === undefined
      ? ''
      : `<footer class="page__footer" aria-hidden="true"><span>${escapeHtml(footerText ?? '')}</span><span>${escapeHtml(number ?? '')}</span></footer>`;
  return { header, footer };
}
