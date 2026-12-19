import type { OutlineInput, PageTemplate } from '../schema/types.js';
import { escapeHtml } from '../utils/escape.js';
import { formatUrlForDisplay } from '../utils/url.js';

import { comparisonTable } from './comparison-table.js';
import { customizationOptionsPage } from './customization-options.js';
import { featureColumns } from './feature-columns.js';
import { gallery } from './gallery.js';
import { sectionDivider } from './section-divider.js';
import { tableOfContents } from './table-of-contents.js';
import {
  renderCustomizations,
  renderDescription,
  renderFeatures,
  renderImage,
  renderMeta,
  renderPurchase,
} from './shared.js';

function productOutlineTitle({
  page,
  product,
}: OutlineInput): string | undefined {
  return page.title ?? product?.name;
}

const cover: PageTemplate = {
  chrome: false,
  outlineTitle: () => undefined,
  render({ catalog, labels, trackUrl, qrCode }) {
    const { brand, link } = catalog;
    const logo =
      brand.logo === undefined
        ? ''
        : `<img class="cover__logo" src="${escapeHtml(brand.logo.src)}" alt="${escapeHtml(brand.logo.alt)}">`;
    const subtitle =
      catalog.subtitle === undefined
        ? ''
        : `<p class="cover__subtitle">${escapeHtml(catalog.subtitle)}</p>`;
    const tagline =
      brand.tagline === undefined
        ? ''
        : `<p class="cover__tagline">${escapeHtml(brand.tagline)}</p>`;
    const linkHtml =
      link === undefined
        ? ''
        : `<p class="cover__link"><a href="${escapeHtml(trackUrl(link.url))}">${escapeHtml(link.label)}</a> <span class="link__url">${escapeHtml(formatUrlForDisplay(link.url))}</span></p>`;
    const linkQr = link?.qr === true ? qrCode(link.url, labels.scanToView) : '';
    return `<div class="cover__band">${logo}<p class="cover__brand">${escapeHtml(brand.name)}</p></div>
<div class="cover__body"><h1 class="cover__title">${escapeHtml(catalog.title)}</h1>${subtitle}</div>
<div class="cover__foot"><div class="cover__foot-text">${tagline}${linkHtml}</div>${linkQr}</div>`;
  },
};

const productHero: PageTemplate = {
  requires: 'product',
  outlineTitle: productOutlineTitle,
  render({ product, labels, trackUrl, qrCode }) {
    if (product === undefined) return '';
    return `<div class="hero__image">${renderImage(product.images[0], 'hero__img', labels)}</div>
<div class="hero__text">
<header><h2>${escapeHtml(product.name)}</h2>${renderMeta(product, labels)}</header>
${renderDescription(product)}
</div>
<div class="hero__details">${renderFeatures(product.features, labels)}${renderCustomizations(product.customizations, labels)}${renderPurchase(product, { labels, trackUrl, qrCode })}</div>`;
  },
};

const productDetail: PageTemplate = {
  requires: 'product',
  outlineTitle: productOutlineTitle,
  render({ product, labels, trackUrl, qrCode }) {
    if (product === undefined) return '';
    const gallery = (
      product.images.length > 0 ? product.images.slice(0, 3) : [undefined]
    )
      .map((image) => renderImage(image, 'detail__img', labels))
      .join('');
    return `<header class="detail__header"><h2>${escapeHtml(product.name)}</h2>${renderMeta(product, labels)}</header>
<div class="detail__columns">
<div class="detail__text">${renderDescription(product)}${renderFeatures(product.features, labels)}${renderCustomizations(product.customizations, labels)}${renderPurchase(product, { labels, trackUrl, qrCode })}</div>
<div class="detail__gallery">${gallery}</div>
</div>`;
  },
};

const productGrid: PageTemplate = {
  requires: 'products',
  outlineTitle: ({ page, labels }) => page.title ?? labels.products,
  render({ page, products, labels, productHref }) {
    const heading =
      page.title === undefined
        ? `<h2 class="sr-only">${escapeHtml(labels.products)}</h2>`
        : `<h2 class="grid__title">${escapeHtml(page.title)}</h2>`;
    const cards = products
      .map((product) => {
        const href = productHref?.(product.id);
        const name =
          href === undefined
            ? escapeHtml(product.name)
            : `<a href="${escapeHtml(href)}">${escapeHtml(product.name)}</a>`;
        return `<article class="card">${renderImage(product.images[0], 'card__img', labels)}
<h3>${name}</h3>${renderMeta(product, labels)}${renderDescription(product)}</article>`;
      })
      .join('');
    return `${heading}<div class="grid">${cards}</div>`;
  },
};

const contact: PageTemplate = {
  outlineTitle: ({ labels }) => labels.contact,
  render({ catalog, labels, trackUrl, qrCode }) {
    const { brand, link } = catalog;
    const { contact: details } = brand;
    const rows: string[] = [];
    if (details?.email !== undefined) {
      rows.push(
        `<li><a href="mailto:${escapeHtml(details.email)}">${escapeHtml(details.email)}</a></li>`
      );
    }
    if (details?.phone !== undefined)
      rows.push(`<li>${escapeHtml(details.phone)}</li>`);
    if (details?.website !== undefined) {
      rows.push(
        `<li><a href="${escapeHtml(details.website)}">${escapeHtml(details.website)}</a></li>`
      );
    }
    if (details?.address !== undefined)
      rows.push(`<li>${escapeHtml(details.address)}</li>`);
    const tagline =
      brand.tagline === undefined
        ? ''
        : `<p class="contact__tagline">${escapeHtml(brand.tagline)}</p>`;
    const linkHtml =
      link === undefined
        ? ''
        : `<div class="contact__online"><p><a class="link__button" href="${escapeHtml(trackUrl(link.url))}">${escapeHtml(link.label)}</a> <span class="link__url">${escapeHtml(formatUrlForDisplay(link.url))}</span></p>${link.qr === true ? qrCode(link.url, labels.scanToView) : ''}</div>`;
    return `<div class="contact__body"><h2>${escapeHtml(labels.contact)}</h2><p class="contact__brand">${escapeHtml(brand.name)}</p>${tagline}<ul class="contact__list">${rows.join('')}</ul>${linkHtml}</div>`;
  },
};

export const builtInTemplates: Readonly<Record<string, PageTemplate>> = {
  cover,
  'product-hero': productHero,
  'product-detail': productDetail,
  'product-grid': productGrid,
  contact,
  'section-divider': sectionDivider,
  'feature-columns': featureColumns,
  'comparison-table': comparisonTable,
  gallery,
  'customization-options': customizationOptionsPage,
  'table-of-contents': tableOfContents,
};
