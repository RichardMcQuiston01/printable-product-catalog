export interface SniffedType {
  mimeType: string;
  extension: string;
}

function startsWith(
  bytes: Uint8Array,
  signature: readonly number[],
  offset = 0
): boolean {
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

/**
 * Identifies an image from its bytes. File names and Content-Type headers are
 * not trusted, so a file cannot pass as an image just by being named one.
 */
export function sniffImageType(bytes: Uint8Array): SniffedType | undefined {
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mimeType: 'image/png', extension: 'png' };
  }
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return { mimeType: 'image/jpeg', extension: 'jpg' };
  }
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38])) {
    return { mimeType: 'image/gif', extension: 'gif' };
  }
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return { mimeType: 'image/webp', extension: 'webp' };
  }
  const head = new TextDecoder('utf-8')
    .decode(bytes.subarray(0, 2048))
    .replace(/^\uFEFF/, '');
  if (/^\s*</.test(head) && /<svg[\s>]/i.test(head)) {
    return { mimeType: 'image/svg+xml', extension: 'svg' };
  }
  return undefined;
}

export function sniffFontType(bytes: Uint8Array): SniffedType | undefined {
  if (startsWith(bytes, [0x77, 0x4f, 0x46, 0x32])) {
    return { mimeType: 'font/woff2', extension: 'woff2' };
  }
  if (startsWith(bytes, [0x77, 0x4f, 0x46, 0x46])) {
    return { mimeType: 'font/woff', extension: 'woff' };
  }
  if (startsWith(bytes, [0x4f, 0x54, 0x54, 0x4f])) {
    return { mimeType: 'font/otf', extension: 'otf' };
  }
  if (
    startsWith(bytes, [0x00, 0x01, 0x00, 0x00]) ||
    startsWith(bytes, [0x74, 0x72, 0x75, 0x65])
  ) {
    return { mimeType: 'font/ttf', extension: 'ttf' };
  }
  return undefined;
}
