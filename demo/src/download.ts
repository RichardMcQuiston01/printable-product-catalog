/** Saves text as a file in the browser. Returns false if the browser refused. */
export function downloadText(
  fileName: string,
  text: string,
  mimeType: string
): boolean {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    // Revoke on the next tick so the download has started.
    setTimeout(() => URL.revokeObjectURL(url), 0);
    return true;
  } catch {
    return false;
  }
}

/**
 * Opens the catalog in a new tab and starts the print dialog, where "Save as
 * PDF" produces the same pages as the PDF export. Returns false if the
 * browser blocked the pop-up.
 */
export function openForPrint(html: string): boolean {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const printWindow = window.open(url, '_blank');
  if (printWindow === null) {
    URL.revokeObjectURL(url);
    return false;
  }
  printWindow.addEventListener('load', () => {
    // The document is loaded, so the blob is no longer needed.
    URL.revokeObjectURL(url);
    printWindow.focus();
    printWindow.print();
  });
  return true;
}
