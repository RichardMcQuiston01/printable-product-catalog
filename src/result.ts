/** Outcome of a fallible operation; callers check `ok` before using `value`. */
export type Result<T, E = CatalogError> =
  | { ok: true; value: T; warnings: string[] }
  | { ok: false; error: E; warnings: string[] };

/** Descriptive, caller-actionable error. */
export interface CatalogError {
  code: string;
  message: string;
  /** Path to the offending field, e.g. `products[2].images[0]`. */
  path?: string;
  /** Every individual problem, when a single call found several. */
  details?: CatalogError[];
}

export function ok<T>(value: T, warnings: string[] = []): Result<T, never> {
  return { ok: true, value, warnings };
}

export function err<E = CatalogError>(
  error: E,
  warnings: string[] = []
): Result<never, E> {
  return { ok: false, error, warnings };
}
