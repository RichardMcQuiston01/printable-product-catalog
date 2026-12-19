export const pngBase64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

export const pngBytes = Uint8Array.from(Buffer.from(pngBase64, 'base64'));

/** Starts with the WOFF2 signature; enough for type detection in tests. */
export const fakeWoff2 = Uint8Array.from([0x77, 0x4f, 0x46, 0x32, 0, 1, 2, 3]);

export const pngDataUri = `data:image/png;base64,${pngBase64}`;

export function catalogWith(
  imageSrc: string,
  extra: Record<string, unknown> = {}
) {
  return {
    title: 'Catalog',
    brand: { name: 'Acme' },
    products: [
      {
        id: 'mug',
        name: 'Mug',
        description: 'A mug.',
        images: [{ src: imageSrc, alt: 'A mug' }],
      },
      {
        id: 'cup',
        name: 'Cup',
        description: 'A cup.',
        images: [{ src: imageSrc, alt: 'A cup' }],
      },
    ],
    ...extra,
  };
}
