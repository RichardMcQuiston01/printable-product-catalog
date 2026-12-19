import type { Result } from '../result.js';

/** Returns `result` with extra warnings appended and duplicates removed. */
export function withWarnings<T>(
  result: Result<T>,
  extra: readonly string[]
): Result<T> {
  return { ...result, warnings: [...new Set([...extra, ...result.warnings])] };
}
