import type { UtmParameters } from '../schema/types.js';

const parameterNames: ReadonlyArray<[keyof UtmParameters, string]> = [
  ['source', 'utm_source'],
  ['medium', 'utm_medium'],
  ['campaign', 'utm_campaign'],
  ['term', 'utm_term'],
  ['content', 'utm_content'],
];

/**
 * Adds UTM parameters to http(s) URLs. Other URLs (mailto, tel, relative)
 * cannot carry them and are returned unchanged, and a `utm_*` value already on
 * the URL is never overwritten.
 */
export function appendUtm(url: string, utm: UtmParameters | undefined): string {
  if (utm === undefined || !/^https?:\/\//i.test(url)) return url;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  for (const [key, parameter] of parameterNames) {
    const value = utm[key];
    if (value !== undefined && !parsed.searchParams.has(parameter)) {
      parsed.searchParams.set(parameter, value);
    }
  }
  return parsed.toString();
}
