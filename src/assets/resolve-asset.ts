import { err, ok, type Result } from '../result.js';

import { fromBase64 } from './encoding.js';
import { sniffFontType, sniffImageType, type SniffedType } from './sniff.js';

export type AssetKind = 'image' | 'font';

export interface ResolvedAsset extends SniffedType {
  bytes: Uint8Array;
}

/** Where and how exports may read image and font files. */
export interface AssetSourceOptions {
  /**
   * Folder that relative paths are read from. Defaults to the current working
   * directory. Files outside it (including via symlinks) are refused.
   */
  baseDir?: string;
  /** In-memory files by the exact `src` string used in the catalog. */
  assets?: Record<string, Uint8Array>;
  /** Set to `false` to refuse http(s) downloads. Defaults to `true`. */
  allowRemote?: boolean;
  /** Per-download timeout. Defaults to 15000. */
  fetchTimeoutMs?: number;
  /** Largest accepted file in bytes. Defaults to 10 MiB. */
  maxAssetBytes?: number;
}

const defaultMaxBytes = 10 * 1024 * 1024;
const defaultTimeoutMs = 15_000;

function parseDataUri(src: string): Uint8Array | undefined {
  const comma = src.indexOf(',');
  if (comma === -1) return undefined;
  const header = src.slice(5, comma);
  const payload = src.slice(comma + 1);
  try {
    return header.endsWith(';base64')
      ? fromBase64(payload)
      : new TextEncoder().encode(decodeURIComponent(payload));
  } catch {
    return undefined;
  }
}

async function readLocalFile(
  src: string,
  options: AssetSourceOptions,
  maxBytes: number
): Promise<Result<Uint8Array>> {
  const [fs, path] = await Promise.all([
    import('node:fs/promises'),
    import('node:path'),
  ]);
  try {
    const base = await fs.realpath(
      path.resolve(options.baseDir ?? process.cwd())
    );
    const target = await fs.realpath(path.resolve(base, src));
    const relative = path.relative(base, target);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      return err({
        code: 'asset-forbidden',
        message: `"${src}" points outside the base folder (${base}). Move the file inside it or set "baseDir".`,
      });
    }
    const info = await fs.stat(target);
    if (info.size > maxBytes) {
      return err({
        code: 'asset-too-large',
        message: `"${src}" is ${info.size} bytes, over the ${maxBytes}-byte limit. Resize it or raise "maxAssetBytes".`,
      });
    }
    return ok(new Uint8Array(await fs.readFile(target)));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return err({
      code: 'asset-not-found',
      message: `Could not read "${src}": ${reason}`,
    });
  }
}

async function download(
  src: string,
  options: AssetSourceOptions,
  maxBytes: number
): Promise<Result<Uint8Array>> {
  if (options.allowRemote === false) {
    return err({
      code: 'asset-forbidden',
      message: `"${src}" is a remote URL but "allowRemote" is false.`,
    });
  }
  try {
    const response = await fetch(src, {
      signal: AbortSignal.timeout(options.fetchTimeoutMs ?? defaultTimeoutMs),
    });
    if (!response.ok) {
      return err({
        code: 'asset-fetch-failed',
        message: `Downloading "${src}" failed with HTTP ${response.status}.`,
      });
    }
    const declared = Number(response.headers.get('content-length'));
    if (Number.isFinite(declared) && declared > maxBytes) {
      return err({
        code: 'asset-too-large',
        message: `"${src}" is ${declared} bytes, over the ${maxBytes}-byte limit.`,
      });
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > maxBytes) {
      return err({
        code: 'asset-too-large',
        message: `"${src}" is ${bytes.length} bytes, over the ${maxBytes}-byte limit.`,
      });
    }
    return ok(bytes);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return err({
      code: 'asset-fetch-failed',
      message: `Downloading "${src}" failed: ${reason}`,
    });
  }
}

/**
 * Loads an image or font from memory, a data URI, an http(s) URL, or a file
 * under `baseDir`, and checks from its bytes that it really is that kind.
 */
export async function resolveAsset(
  src: string,
  kind: AssetKind,
  options: AssetSourceOptions = {}
): Promise<Result<ResolvedAsset>> {
  const maxBytes = options.maxAssetBytes ?? defaultMaxBytes;
  let loaded: Result<Uint8Array>;

  const inMemory = options.assets?.[src];
  if (inMemory !== undefined) {
    loaded = ok(inMemory);
  } else if (/^data:/i.test(src)) {
    const bytes = parseDataUri(src);
    loaded =
      bytes === undefined
        ? err({
            code: 'asset-unsupported',
            message: 'A data URI could not be decoded.',
          })
        : ok(bytes);
  } else if (/^https?:\/\//i.test(src)) {
    loaded = await download(src, options, maxBytes);
  } else if (/^[a-z][a-z0-9+.-]*:/i.test(src)) {
    loaded = err({
      code: 'asset-unsupported',
      message: `"${src}" uses an unsupported scheme. Use http(s), a data URI, or a relative path.`,
    });
  } else {
    loaded = await readLocalFile(src, options, maxBytes);
  }
  if (!loaded.ok) return loaded;

  if (loaded.value.length > maxBytes) {
    return err({
      code: 'asset-too-large',
      message: `"${src.slice(0, 80)}" is ${loaded.value.length} bytes, over the ${maxBytes}-byte limit.`,
    });
  }
  const type =
    kind === 'image'
      ? sniffImageType(loaded.value)
      : sniffFontType(loaded.value);
  if (type === undefined) {
    const expected =
      kind === 'image'
        ? 'PNG, JPEG, GIF, WebP, or SVG image'
        : 'WOFF2, WOFF, TTF, or OTF font';
    return err({
      code: 'asset-unsupported',
      message: `"${src.slice(0, 80)}" is not a ${expected}.`,
    });
  }
  return ok({ ...type, bytes: loaded.value });
}
