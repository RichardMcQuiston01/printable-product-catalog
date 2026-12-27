import { ok, type Result } from '../result.js';
import {
  renderCatalogHtml,
  type RenderOptions,
} from '../render/render-catalog.js';

const entities: Readonly<Record<string, string>> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
};

/** Reverses `escapeHtml`, and nothing else. */
function decodeEscapedText(text: string): string {
  return text.replace(
    /&(?:amp|lt|gt|quot|#39);/g,
    (entity) => entities[entity] ?? entity
  );
}

export interface CatalogPreview {
  /** The complete HTML document. */
  html: string;
  /** Number of pages in the document. */
  pageCount: number;
  /** The catalog title, handy for the iframe's `title`. */
  title: string;
  /**
   * Attributes for an `<iframe>`. The document has no scripts, so the empty
   * `sandbox` (everything blocked) is safe and recommended for untrusted data.
   * Note that links inside it navigate the frame itself.
   */
  iframe: { srcdoc: string; sandbox: ''; title: string };
}

/**
 * Renders the catalog for an on-screen preview: the same HTML as
 * `renderCatalogHtml`, plus what a host app needs to show it in an iframe.
 * Works in browsers as well as Node.
 */
export function renderCatalogPreview(
  input: unknown,
  options: RenderOptions = {}
): Result<CatalogPreview> {
  const rendered = renderCatalogHtml(input, options);
  if (!rendered.ok) return rendered;
  const html = rendered.value;
  // The title in the HTML is escaped; the frame's name must be plain text.
  const title = decodeEscapedText(
    /<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? 'Catalog'
  );
  const pageCount = html.match(/<section class="page /g)?.length ?? 0;
  return ok(
    {
      html,
      pageCount,
      title,
      iframe: { srcdoc: html, sandbox: '', title: `${title} preview` },
    },
    rendered.warnings
  );
}
