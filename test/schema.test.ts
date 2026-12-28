import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { Ajv } from 'ajv';
import { describe, expect, it } from 'vitest';

import { validateCatalog } from '../src/index.js';

import { catalogWith, pngDataUri } from './fixtures.js';

const root = join(import.meta.dirname, '..');
const read = (path: string): unknown =>
  JSON.parse(readFileSync(join(root, path), 'utf8'));

const ajv = new Ajv({ strict: false, allErrors: true });
const validate = ajv.compile(read('catalog.schema.json') as object);

describe('catalog.schema.json', () => {
  it.each(['examples/sample-catalog.json', 'examples/template-showcase.json'])(
    'accepts %s, which the validator also accepts',
    (path) => {
      const data = read(path);
      expect(validate(data), JSON.stringify(validate.errors)).toBe(true);
      expect(validateCatalog(data).ok).toBe(true);
    }
  );

  it('accepts a minimal catalog and every built-in field the validator reads', () => {
    const data = catalogWith(pngDataUri, {
      currency: 'USD',
      productTemplate: 'gallery',
      tableOfContents: true,
      theme: {
        preset: 'bold',
        fontPairing: 'warm',
        palette: { accent: '#fff' },
      },
      pages: [{ template: 'feature-columns', items: [{ title: 'A' }] }],
    });
    expect(validate(data), JSON.stringify(validate.errors)).toBe(true);
  });

  it('flags typos and wrong types that an editor should catch', () => {
    expect(validate({ title: 'T', brand: { name: 'B' } })).toBe(false); // no products
    expect(
      validate({ title: 'T', brand: { name: 'B' }, products: [], prodcuts: [] })
    ).toBe(false);
    expect(
      validate({
        title: 'T',
        brand: { name: 'B' },
        products: [{ id: 'a', name: 'A', priceAmount: 'ten' }],
      })
    ).toBe(false);
    expect(
      validate({
        title: 'T',
        brand: { name: 'B' },
        products: [],
        theme: { preset: 'neon' },
      })
    ).toBe(false);
  });

  it('lists every built-in template id', async () => {
    const { builtInTemplates } = await import('../src/templates/built-in.js');
    const schema = read('catalog.schema.json') as {
      definitions: {
        Page: { properties: { template: { anyOf: { enum?: string[] }[] } } };
      };
    };
    const listed = schema.definitions.Page.properties.template.anyOf[0]?.enum;
    expect([...(listed ?? [])].sort()).toEqual(
      Object.keys(builtInTemplates).sort()
    );
  });
});
