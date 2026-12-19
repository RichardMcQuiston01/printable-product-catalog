import QRCode from 'qrcode';

import { err, ok, type Result } from '../result.js';
import type { QrErrorCorrection } from '../schema/types.js';
import { escapeHtml } from '../utils/escape.js';

export interface QrSvgOptions {
  errorCorrection?: QrErrorCorrection;
  /** Module color. Defaults to black. */
  dark?: string;
  /** Background color. Defaults to white. */
  light?: string;
  /** Printed size in millimetres. Omit to let the SVG scale to its container. */
  sizeMm?: number;
  /** Accessible description. Defaults to a generic one. */
  label?: string;
}

/** The QR specification requires 4 empty modules around the code for reliable scanning. */
const quietZoneModules = 4;

/**
 * Makes a QR code as an SVG string. The result always includes the quiet zone
 * and draws all dark modules as one path, so it stays small and prints crisply.
 */
export function generateQrSvg(
  text: string,
  options: QrSvgOptions = {}
): Result<string> {
  if (text === '') {
    return err({
      code: 'qr-empty',
      message: 'A QR code needs some text or a URL to encode.',
    });
  }

  let modules: { size: number; get(row: number, column: number): number };
  try {
    modules = QRCode.create(text, {
      errorCorrectionLevel: options.errorCorrection ?? 'M',
    }).modules;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return err({
      code: 'qr-too-long',
      message: `A QR code could not be made for "${text.slice(0, 60)}": ${reason}. Use a shorter URL or a lower error-correction level.`,
    });
  }

  const { size } = modules;
  const total = size + quietZoneModules * 2;
  const runs: string[] = [];
  for (let row = 0; row < size; row += 1) {
    let column = 0;
    while (column < size) {
      if (modules.get(row, column) === 0) {
        column += 1;
        continue;
      }
      const start = column;
      while (column < size && modules.get(row, column) !== 0) column += 1;
      runs.push(
        `M${start + quietZoneModules} ${row + quietZoneModules}h${column - start}v1h-${column - start}z`
      );
    }
  }

  const label = escapeHtml(options.label ?? 'QR code');
  const dimensions =
    options.sizeMm === undefined
      ? ''
      : ` width="${options.sizeMm}mm" height="${options.sizeMm}mm"`;
  return ok(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}"${dimensions} role="img" aria-label="${label}" shape-rendering="crispEdges"><title>${label}</title><rect width="${total}" height="${total}" fill="${escapeHtml(options.light ?? '#ffffff')}"/><path fill="${escapeHtml(options.dark ?? '#000000')}" d="${runs.join('')}"/></svg>`
  );
}
