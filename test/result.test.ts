import { describe, expect, it } from 'vitest';

import { err, ok } from '../src/index.js';

describe('Result helpers', () => {
  it('wraps a value with warnings', () => {
    expect(ok(42, ['careful'])).toEqual({
      ok: true,
      value: 42,
      warnings: ['careful'],
    });
  });

  it('wraps a descriptive error', () => {
    const result = err({
      code: 'missing-image',
      message: 'Product "Mug" has no image.',
      path: 'products[0].images',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('missing-image');
  });
});
