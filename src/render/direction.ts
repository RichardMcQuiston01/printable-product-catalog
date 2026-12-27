const rightToLeftLanguages = new Set([
  'ar',
  'he',
  'fa',
  'ur',
  'ps',
  'yi',
  'dv',
]);

/** `'rtl'` for languages written right to left, judged by the primary subtag. */
export function directionForLanguage(lang: string): 'ltr' | 'rtl' {
  const primary = lang.trim().toLowerCase().split(/[-_]/)[0] ?? '';
  return rightToLeftLanguages.has(primary) ? 'rtl' : 'ltr';
}
