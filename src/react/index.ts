import {
  createElement,
  useEffect,
  useMemo,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';

import { renderCatalogPreview } from '../preview/preview.js';
import type { RenderOptions } from '../render/render-catalog.js';
import type { CatalogError } from '../result.js';

export interface CatalogPreviewProps {
  /** Plain catalog data. Memoize it (or keep it in state) so it only renders when it changes. */
  catalog: unknown;
  /** Render options. Memoize this object too. */
  options?: RenderOptions;
  className?: string;
  style?: CSSProperties;
  /** Accessible name of the frame. Defaults to the catalog title. */
  title?: string;
  /** Called after each successful render with the warnings (possibly empty). */
  onWarnings?: (warnings: string[]) => void;
  /** Shown instead of the frame when the catalog cannot be rendered. */
  renderError?: (error: CatalogError) => ReactNode;
}

/**
 * Shows the catalog in a sandboxed iframe. It renders the HTML itself, so it
 * needs no server, and works in Vite and Next.js client components.
 */
export function CatalogPreview(props: CatalogPreviewProps): ReactElement {
  const { catalog, options, className, style, title, onWarnings, renderError } =
    props;
  const result = useMemo(
    () => renderCatalogPreview(catalog, options),
    [catalog, options]
  );

  useEffect(() => {
    if (result.ok) onWarnings?.(result.warnings);
  }, [result, onWarnings]);

  if (!result.ok) {
    return createElement(
      'div',
      { role: 'alert', ...(className !== undefined && { className }) },
      renderError === undefined
        ? `The catalog could not be shown: ${result.error.message}`
        : renderError(result.error)
    );
  }

  const { iframe } = result.value;
  return createElement('iframe', {
    srcDoc: iframe.srcdoc,
    sandbox: iframe.sandbox,
    title: title ?? iframe.title,
    ...(className !== undefined && { className }),
    style: { width: '100%', height: '80vh', border: 0, ...style },
  });
}
