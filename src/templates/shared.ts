import type {
  CustomizationOption,
  ImageRef,
  Labels,
  Product,
  TemplateContext,
} from '../schema/types.js';
import { escapeHtml } from '../utils/escape.js';
import { formatUrlForDisplay } from '../utils/url.js';

export function renderImage(
  image: ImageRef | undefined,
  className: string,
  labels: Labels
): string {
  if (image === undefined) {
    return `<div class="${className} image-placeholder" role="img" aria-label="${escapeHtml(labels.noImage)}"><span>${escapeHtml(labels.noImage)}</span></div>`;
  }
  return `<img class="${className}" src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt)}">`;
}

export function renderFeatures(features: string[], labels: Labels): string {
  if (features.length === 0) return '';
  const items = features
    .map((feature) => `<li>${escapeHtml(feature)}</li>`)
    .join('');
  return `<section class="block"><h3>${escapeHtml(labels.features)}</h3><ul class="features">${items}</ul></section>`;
}

export function renderCustomizations(
  options: CustomizationOption[],
  labels: Labels
): string {
  if (options.length === 0) return '';
  const rows = options
    .map((option) => {
      const description =
        option.description === undefined
          ? ''
          : `<p class="option__note">${escapeHtml(option.description)}</p>`;
      return `<div class="option"><dt>${escapeHtml(option.name)}</dt><dd>${escapeHtml(option.choices.join(' · '))}${description}</dd></div>`;
    })
    .join('');
  return `<section class="block"><h3>${escapeHtml(labels.customizationOptions)}</h3><dl class="options">${rows}</dl></section>`;
}

export type PurchaseTools = Pick<
  TemplateContext,
  'labels' | 'trackUrl' | 'qrCode'
>;

/**
 * "Where to buy": each link as a button on screen and as underlined text with
 * its address in print, an optional QR code beside it, and a "Scan to order"
 * code for the product's `qrTarget`.
 */
export function renderPurchase(product: Product, tools: PurchaseTools): string {
  const { labels, trackUrl, qrCode } = tools;
  if (product.links.length === 0 && product.qrTarget === undefined) return '';

  const items = product.links
    .map((link) => {
      const qr = link.qr === true ? qrCode(link.url, labels.scanToOrder) : '';
      return `<li class="link"><div class="link__text"><a class="link__button" href="${escapeHtml(trackUrl(link.url))}">${escapeHtml(link.label)}</a> <span class="link__url">${escapeHtml(formatUrlForDisplay(link.url))}</span></div>${qr}</li>`;
    })
    .join('');
  const list = items === '' ? '' : `<ul class="links">${items}</ul>`;
  const orderCode =
    product.qrTarget === undefined
      ? ''
      : qrCode(product.qrTarget, labels.scanToOrder);
  return `<section class="block block--wide"><h3>${escapeHtml(labels.whereToBuy)}</h3><div class="purchase">${list}${orderCode}</div></section>`;
}

export function renderMeta(product: Product, labels: Labels): string {
  const parts: string[] = [];
  if (product.price !== undefined) {
    parts.push(`<span class="meta__price">${escapeHtml(product.price)}</span>`);
  }
  if (product.sku !== undefined) {
    parts.push(
      `<span class="meta__sku">${escapeHtml(labels.sku)} ${escapeHtml(product.sku)}</span>`
    );
  }
  return parts.length === 0 ? '' : `<p class="meta">${parts.join('')}</p>`;
}

export function renderDescription(product: Product): string {
  return product.description === undefined
    ? ''
    : `<p class="description">${escapeHtml(product.description)}</p>`;
}
