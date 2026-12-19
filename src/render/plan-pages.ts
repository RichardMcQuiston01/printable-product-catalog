import { err, ok, type Result } from '../result.js';
import type {
  Catalog,
  Labels,
  OutlineEntry,
  PageSpec,
  PageTemplate,
  Product,
} from '../schema/types.js';
import { entriesPerContentsPage } from '../templates/table-of-contents.js';

export const tableOfContentsId = 'table-of-contents';

export interface PlannedPage {
  spec: PageSpec;
  template: PageTemplate;
  /** Where this page came from in the input, for error messages. */
  path: string;
  /** 1-based, after table-of-contents pages are expanded. */
  pageNumber: number;
  /** Title of the latest section divider at or before this page. */
  section?: string;
  product?: Product;
  products: Product[];
  /** Set on table-of-contents pages. */
  outlinePart?: { entries: OutlineEntry[]; index: number; count: number };
}

export interface PagePlan {
  pages: PlannedPage[];
  outline: OutlineEntry[];
}

interface Draft {
  spec: PageSpec;
  templateId: string;
  path: string;
}

function defaultDrafts(catalog: Catalog): Draft[] {
  return [
    { spec: { template: 'cover' }, templateId: 'cover', path: 'pages[0]' },
    ...catalog.products.map((product, index) => {
      const templateId =
        product.template ?? catalog.productTemplate ?? 'product-hero';
      return {
        spec: { template: templateId, productId: product.id },
        templateId,
        path:
          product.template === undefined
            ? `products[${index}]`
            : `products[${index}].template`,
      };
    }),
    {
      spec: { template: 'contact' },
      templateId: 'contact',
      path: 'pages[last]',
    },
  ];
}

/**
 * Decides the final page list: defaults or the caller's `pages`, an automatic
 * table of contents, page numbers, sections, and the outline. Pure and
 * deterministic, so the same catalog always produces the same pages.
 */
export function planPages(
  catalog: Catalog,
  templates: Readonly<Record<string, PageTemplate>>,
  labels: Labels
): Result<PagePlan> {
  const drafts: Draft[] =
    catalog.pages?.map((spec, index) => ({
      spec,
      templateId: spec.template,
      path: `pages[${index}]`,
    })) ?? defaultDrafts(catalog);

  if (
    catalog.tableOfContents === true &&
    !drafts.some((draft) => draft.templateId === tableOfContentsId)
  ) {
    const afterCover = drafts[0]?.templateId === 'cover' ? 1 : 0;
    drafts.splice(afterCover, 0, {
      spec: { template: tableOfContentsId },
      templateId: tableOfContentsId,
      path: 'tableOfContents',
    });
  }

  const productsById = new Map(catalog.products.map((p) => [p.id, p]));
  const resolved: (Draft & {
    template: PageTemplate;
    product?: Product;
    products: Product[];
  })[] = [];

  for (const draft of drafts) {
    const template = templates[draft.templateId];
    if (template === undefined) {
      return err({
        code: 'unknown-template',
        path: draft.path,
        message: `"${draft.path}" uses template "${draft.templateId}", which is not registered. Available: ${Object.keys(templates).join(', ')}.`,
      });
    }
    const product =
      draft.spec.productId === undefined
        ? undefined
        : productsById.get(draft.spec.productId);
    const products = (draft.spec.productIds ?? [])
      .map((id) => productsById.get(id))
      .filter((found): found is Product => found !== undefined);
    if (template.requires === 'product' && product === undefined) {
      return err({
        code: 'missing-product',
        path: draft.path,
        message: `"${draft.path}" uses template "${draft.templateId}", which needs a "productId".`,
      });
    }
    if (template.requires === 'products' && products.length === 0) {
      return err({
        code: 'missing-products',
        path: draft.path,
        message: `"${draft.path}" uses template "${draft.templateId}", which needs a non-empty "productIds" list.`,
      });
    }
    resolved.push({
      ...draft,
      template,
      products,
      ...(product !== undefined && { product }),
    });
  }

  const titleFor = (item: (typeof resolved)[number]): string | undefined => {
    if (item.spec.toc === false) return undefined;
    const input = {
      catalog,
      page: item.spec,
      labels,
      products: item.products,
      ...(item.product !== undefined && { product: item.product }),
    };
    return (
      item.template.outlineTitle?.(input) ??
      (item.template.outlineTitle === undefined
        ? (item.spec.title ?? item.product?.name)
        : undefined)
    );
  };

  const listed = resolved.filter(
    (item) => item.templateId !== tableOfContentsId && titleFor(item)
  ).length;
  const contentsPages = Math.max(1, Math.ceil(listed / entriesPerContentsPage));

  // Expand table-of-contents drafts into their final page count.
  const expanded: { item: (typeof resolved)[number]; part?: number }[] = [];
  for (const item of resolved) {
    if (item.templateId === tableOfContentsId) {
      for (let part = 0; part < contentsPages; part += 1) {
        expanded.push({ item, part });
      }
    } else {
      expanded.push({ item });
    }
  }

  const outline: OutlineEntry[] = [];
  let section: string | undefined;
  let insideSection = false;
  const sections: (string | undefined)[] = [];
  expanded.forEach(({ item, part }, index) => {
    const pageNumber = index + 1;
    const title = part === undefined ? titleFor(item) : undefined;
    if (item.template.section === true) {
      section = title ?? item.spec.title;
      insideSection = true;
      sections.push(section);
      if (title !== undefined) {
        outline.push({
          title,
          page: pageNumber,
          href: `#page-${pageNumber}`,
          level: 1,
        });
      }
      return;
    }
    sections.push(section);
    if (title !== undefined) {
      outline.push({
        title,
        page: pageNumber,
        href: `#page-${pageNumber}`,
        level: insideSection ? 2 : 1,
      });
    }
  });

  const pages: PlannedPage[] = expanded.map(({ item, part }, index) => {
    const sectionTitle = sections[index];
    return {
      spec: item.spec,
      template: item.template,
      path: item.path,
      pageNumber: index + 1,
      products: item.products,
      ...(item.product !== undefined && { product: item.product }),
      ...(sectionTitle !== undefined && { section: sectionTitle }),
      ...(part !== undefined && {
        outlinePart: {
          entries: outline.slice(
            part * entriesPerContentsPage,
            (part + 1) * entriesPerContentsPage
          ),
          index: part,
          count: contentsPages,
        },
      }),
    };
  });
  return ok({ pages, outline });
}
