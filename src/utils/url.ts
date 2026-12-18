const hasScheme = /^[a-z][a-z0-9+.-]*:/i;
const whitespace = /\s/;

/** Whitespace or control characters, which browsers strip from URLs and attackers use to hide schemes. */
function hasWhitespaceOrControl(value: string): boolean {
  if (whitespace.test(value)) return true;
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}
const safeImageDataUri = /^data:image\/(png|jpe?g|gif|webp|svg\+xml)[;,]/i;

/** True for http(s) URLs, relative paths, and `data:image/*` URIs. */
export function isSafeImageSrc(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === '') return false;
  if (/^data:/i.test(trimmed)) return safeImageDataUri.test(trimmed);
  if (hasWhitespaceOrControl(trimmed)) return false;
  if (!hasScheme.test(trimmed)) return true;
  return /^https?:/i.test(trimmed);
}

/** True for http(s), mailto, and tel URLs and for relative paths. */
export function isSafeLinkUrl(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === '' || hasWhitespaceOrControl(trimmed)) return false;
  if (!hasScheme.test(trimmed)) return true;
  return /^(https?|mailto|tel):/i.test(trimmed);
}
