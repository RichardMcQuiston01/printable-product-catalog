import type { PageTemplate } from '../schema/types.js';
import { escapeHtml } from '../utils/escape.js';

import { renderImage } from './shared.js';

const maxImages = 6;

/** Large photos of one product, laid out by how many there are. */
export const gallery: PageTemplate = {
  requires: 'product',
  outlineTitle: ({ product }) =>
    product === undefined ? undefined : product.name,
  render({ product, page, labels, warn }) {
    if (product === undefined) return '';
    if (product.images.length > maxImages) {
      warn(
        `Product "${product.name}" has ${product.images.length} images; the gallery shows the first ${maxImages}.`
      );
    }
    const images = product.images.slice(0, maxImages);
    const figures = (images.length === 0 ? [undefined] : images)
      .map(
        (image) =>
          `<div class="gallery__item">${renderImage(image, 'gallery__img', labels)}</div>`
      )
      .join('');
    return `<h2 class="gallery__title">${escapeHtml(page.title ?? product.name)}</h2>
<div class="gallery gallery--${Math.max(1, images.length)}">${figures}</div>`;
  },
  css: `
.gallery__title { font-size: 22pt; border-bottom: 3px solid var(--color-accent); padding-bottom: 0.12in; }
.gallery { flex: 1; min-height: 0; display: grid; gap: 0.15in; grid-template-columns: 1fr 1fr; grid-auto-rows: 1fr; }
.gallery--1 { grid-template-columns: 1fr; }
.gallery--3 .gallery__item:first-child { grid-column: 1 / -1; }
.gallery--5 .gallery__item:first-child { grid-column: 1 / -1; }
.gallery__item { position: relative; min-height: 0; background: var(--color-surface); }
.gallery__img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
`,
};
