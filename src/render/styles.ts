import type { PageSize } from '../schema/types.js';

const pageDimensions: Readonly<
  Record<PageSize, { width: string; height: string; cssName: string }>
> = {
  letter: { width: '8.5in', height: '11in', cssName: 'letter' },
  a4: { width: '210mm', height: '297mm', cssName: 'A4' },
};

/** Layout and print CSS. Colors and fonts come only from theme variables. */
export function buildStyles(pageSize: PageSize): string {
  const { width, height, cssName } = pageDimensions[pageSize];
  return `
@page { size: ${cssName}; margin: 0; }
:root { --page-width: ${width}; --page-height: ${height}; --page-padding: 0.6in; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; background: #e9ecf1; color: var(--color-text); font-family: var(--font-body); font-size: 11pt; line-height: 1.5; }
h1, h2, h3 { font-family: var(--font-heading); color: var(--color-primary); line-height: 1.2; margin: 0; }
p { margin: 0 0 0.6em; }
a { color: var(--color-secondary); }
img { max-width: 100%; }

.catalog { padding: 24px 0; }
.page { position: relative; width: var(--page-width); height: var(--page-height); margin: 0 auto 24px; padding: var(--page-padding); padding-bottom: calc(var(--page-padding) + 0.3in); background: var(--color-background); overflow: hidden; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.18); break-after: page; break-inside: avoid; display: flex; flex-direction: column; gap: 0.25in; }
.page__footer { position: absolute; left: var(--page-padding); right: var(--page-padding); bottom: 0.3in; display: flex; justify-content: space-between; font-size: 8.5pt; color: var(--color-muted-text); border-top: 1px solid var(--color-surface); padding-top: 0.08in; }
.page__header { position: absolute; left: var(--page-padding); right: var(--page-padding); top: 0.28in; font-size: 8.5pt; letter-spacing: 0.06em; text-transform: uppercase; color: var(--color-muted-text); }
.sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
a:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }

.block { break-inside: avoid; margin-bottom: 0.2in; }
.block h3 { font-size: 11pt; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-secondary); margin-bottom: 0.08in; }
.description { font-size: 11.5pt; }
.features { margin: 0; padding-left: 1.1em; }
.features li { margin-bottom: 0.2em; }
.options { margin: 0; }
.option { margin-bottom: 0.1in; }
.option dt { font-weight: 600; }
.option dd { margin: 0; color: var(--color-muted-text); }
.option__note { font-size: 9.5pt; margin: 0.15em 0 0; }
.block--wide { grid-column: 1 / -1; }
.purchase { display: flex; gap: 0.3in; align-items: flex-start; }
.links { flex: 1; min-width: 0; list-style: none; margin: 0; padding: 0; }
.link { display: flex; align-items: center; gap: 0.15in; margin-bottom: 0.1in; }
.link__text { flex: 1; min-width: 0; }
.link__button { display: inline-block; background: var(--color-primary); color: var(--color-on-primary); padding: 0.06in 0.18in; border-radius: 0.04in; text-decoration: none; font-weight: 600; font-size: 10pt; }
.link__url { display: block; margin-top: 0.04in; font-size: 8.5pt; color: var(--color-muted-text); word-break: break-all; }
.qr { flex: none; margin: 0; text-align: center; }
.qr svg { display: block; }
.qr figcaption { max-width: 28mm; margin: 0.04in auto 0; font-size: 8pt; line-height: 1.3; color: var(--color-muted-text); }
.meta { display: flex; gap: 0.2in; margin: 0.08in 0 0; color: var(--color-muted-text); font-size: 10pt; }
.meta__price { color: var(--color-primary); font-weight: 700; font-size: 13pt; }
div.image-placeholder { display: flex; align-items: center; justify-content: center; background: var(--color-surface); color: var(--color-muted-text); font-size: 10pt; min-height: 1.5in; }

.page--cover { padding: 0; gap: 0; background: var(--color-primary); color: var(--color-on-primary); justify-content: space-between; }
.cover__band { padding: 0.8in var(--page-padding) 0; display: flex; align-items: center; gap: 0.2in; }
.cover__logo { max-height: 0.9in; max-width: 2.2in; object-fit: contain; }
.cover__brand { margin: 0; font-size: 14pt; letter-spacing: 0.12em; text-transform: uppercase; }
.cover__body { padding: 0 var(--page-padding); border-left: 0.12in solid var(--color-accent); margin-left: var(--page-padding); }
.page--cover h1 { color: var(--color-on-primary); font-size: 40pt; }
.cover__subtitle { font-size: 16pt; margin-top: 0.2in; opacity: 0.92; }
.cover__foot { padding: 0 var(--page-padding) 0.8in; font-size: 12pt; display: flex; align-items: flex-end; justify-content: space-between; gap: 0.3in; }
.cover__link { margin: 0.1in 0 0; }
.page--cover a { color: var(--color-on-primary); }
.page--cover .link__url { color: var(--color-on-primary); opacity: 0.85; }
.page--cover .qr figcaption { color: var(--color-on-primary); }

.page--product-hero .hero__image { position: relative; flex: 1 1 0; min-height: 2.2in; background: var(--color-surface); }
.hero__img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.hero__text, .hero__details { flex: none; }
.page--product-hero h2 { font-size: 24pt; }
.hero__details { display: grid; grid-template-columns: 1fr 1fr; column-gap: 0.3in; align-items: start; }

.detail__header { border-bottom: 3px solid var(--color-accent); padding-bottom: 0.12in; }
.page--product-detail h2 { font-size: 24pt; }
.detail__columns { display: grid; grid-template-columns: 1.1fr 1fr; gap: 0.3in; flex: 1; min-height: 0; }
.detail__gallery { display: flex; flex-direction: column; gap: 0.15in; }
.detail__img { width: 100%; flex: 1; min-height: 0; object-fit: cover; background: var(--color-surface); }

.grid__title { font-size: 22pt; border-bottom: 3px solid var(--color-accent); padding-bottom: 0.12in; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.25in; }
.card { break-inside: avoid; }
.card__img { width: 100%; height: 2.2in; object-fit: cover; display: block; background: var(--color-surface); margin-bottom: 0.1in; }
.card h3 { font-size: 13pt; }
.card h3 a { color: inherit; text-decoration: none; }
.card .description { font-size: 10pt; }

.contact__body { margin: auto 0; border-left: 0.12in solid var(--color-accent); padding-left: 0.3in; }
.page--contact h2 { font-size: 26pt; margin-bottom: 0.15in; }
.contact__brand { font-size: 16pt; font-weight: 600; }
.contact__tagline { color: var(--color-muted-text); }
.contact__list { list-style: none; padding: 0; margin: 0.2in 0 0; }
.contact__list li { margin-bottom: 0.08in; }
.contact__online { margin-top: 0.3in; display: flex; align-items: center; gap: 0.25in; }

@media print {
  body { background: none; }
  .catalog { padding: 0; }
  .page { margin: 0; box-shadow: none; }
  .page:last-child { break-after: auto; }
  .link__button { background: none; color: var(--color-primary); padding: 0; border-radius: 0; text-decoration: underline; }
}
`.trim();
}
