import type {
  CustomizationOption,
  ImageRef,
  Labels,
  Product,
  ProductLink,
} from '../schema/types.js';
import { escapeHtml } from '../utils/escape.js';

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

/** Links show their address as text too, because printed pages cannot be clicked. */
export function renderLinks(links: ProductLink[], labels: Labels): string {
  if (links.length === 0) return '';
  const items = links
    .map(
      (link) =>
        `<li><a href="${escapeHtml(link.url)}">${escapeHtml(link.label)}</a> <span class="link__url">${escapeHtml(link.url)}</span></li>`
    )
    .join('');
  return `<section class="block"><h3>${escapeHtml(labels.whereToBuy)}</h3><ul class="links">${items}</ul></section>`;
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
