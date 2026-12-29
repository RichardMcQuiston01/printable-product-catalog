import { CatalogPreview } from '@richardmcquiston01/create-printable-catalog/react';
import {
  builtInThemes,
  fontPairings,
  renderCatalogHtml,
  type Catalog,
  type FontPairingName,
  type PageSize,
  type ThemePresetName,
} from '@richardmcquiston01/create-printable-catalog/browser';
import type { RenderOptions } from '@richardmcquiston01/create-printable-catalog/browser';
import { useCallback, useMemo, useState, type ReactElement } from 'react';

import showcaseCatalog from '../../examples/template-showcase.json';
import { DonateCard } from './components/donate-card';
import { downloadText, openForPrint } from './download';
import { applyLayout, layoutLabels, type LayoutId } from './layouts';

const languages = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ar', label: 'العربية (RTL)' },
] as const;

const presetNames = Object.keys(builtInThemes) as ThemePresetName[];
const pairingNames = Object.keys(fontPairings) as FontPairingName[];
const layoutIds = Object.keys(layoutLabels) as LayoutId[];

export function App(): ReactElement {
  const [layoutId, setLayoutId] = useState<LayoutId>('showcase');
  const [preset, setPreset] = useState<ThemePresetName>('modern');
  const [fontPairing, setFontPairing] = useState<FontPairingName>('modern');
  const [pageSize, setPageSize] = useState<PageSize>('letter');
  const [lang, setLang] = useState<string>('en');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [notice, setNotice] = useState<string>('');

  const catalog = useMemo(
    () => applyLayout(showcaseCatalog as unknown as Catalog, layoutId),
    [layoutId]
  );
  const options = useMemo<RenderOptions>(
    () => ({
      pageSize,
      lang,
      theme: { preset, fontPairing },
      // Loads the pairing's web fonts in the browser (needs internet).
      googleFonts: fontPairings[fontPairing].googleFonts,
    }),
    [pageSize, lang, preset, fontPairing]
  );

  const handleDownloadHtml = useCallback((): void => {
    const rendered = renderCatalogHtml(catalog, options);
    if (!rendered.ok) {
      setNotice(`Could not build the HTML: ${rendered.error.message}`);
      return;
    }
    const saved = downloadText('catalog.html', rendered.value, 'text/html');
    setNotice(
      saved ? 'Saved catalog.html.' : 'Your browser blocked the download.'
    );
  }, [catalog, options]);

  const handlePrint = useCallback((): void => {
    const rendered = renderCatalogHtml(catalog, options);
    if (!rendered.ok) {
      setNotice(`Could not build the HTML: ${rendered.error.message}`);
      return;
    }
    setNotice(
      openForPrint(rendered.value)
        ? 'Choose "Save as PDF" in the print dialog.'
        : 'Your browser blocked the new tab. Allow pop-ups and try again.'
    );
  }, [catalog, options]);

  const handleDownloadJson = useCallback((): void => {
    const saved = downloadText(
      'catalog.json',
      // Save the chosen look too, so the file reproduces the preview.
      JSON.stringify(
        { ...catalog, theme: { ...catalog.theme, ...options.theme } },
        null,
        2
      ),
      'application/json'
    );
    setNotice(
      saved ? 'Saved catalog.json.' : 'Your browser blocked the download.'
    );
  }, [catalog, options]);

  return (
    <div className="demo">
      <header className="demo__header">
        <h1>create-printable-catalog</h1>
        <p>
          One product list, three outputs: print it, link it, or deploy it. All
          products below are fictional.
        </p>
      </header>

      <div className="demo__body">
        <aside className="demo__controls" aria-label="Catalog options">
          <label>
            Layout
            <select
              value={layoutId}
              onChange={(event) => setLayoutId(event.target.value as LayoutId)}
            >
              {layoutIds.map((id) => (
                <option key={id} value={id}>
                  {layoutLabels[id]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Theme
            <select
              value={preset}
              onChange={(event) =>
                setPreset(event.target.value as ThemePresetName)
              }
            >
              {presetNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Fonts
            <select
              value={fontPairing}
              onChange={(event) =>
                setFontPairing(event.target.value as FontPairingName)
              }
            >
              {pairingNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Page size
            <select
              value={pageSize}
              onChange={(event) => setPageSize(event.target.value as PageSize)}
            >
              <option value="letter">Letter</option>
              <option value="a4">A4</option>
            </select>
          </label>
          <label>
            Language
            <select
              value={lang}
              onChange={(event) => setLang(event.target.value)}
            >
              {languages.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.label}
                </option>
              ))}
            </select>
          </label>

          <div className="demo__actions">
            <button type="button" onClick={handleDownloadHtml}>
              Download HTML
            </button>
            <button type="button" onClick={handlePrint}>
              Print / Save as PDF
            </button>
            <button type="button" onClick={handleDownloadJson}>
              Download catalog JSON
            </button>
          </div>
          <p className="demo__notice" role="status">
            {notice}
          </p>
          {warnings.length > 0 && (
            <ul className="demo__warnings" aria-label="Render warnings">
              {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
          <p className="demo__hint">
            The static-site, zip, and server-side PDF exports run in Node:{' '}
            <code>npx @richardmcquiston01/create-printable-catalog build</code>
          </p>
        </aside>

        <main className="demo__preview">
          <CatalogPreview
            catalog={catalog}
            options={options}
            onWarnings={setWarnings}
            className="demo__frame"
            style={{ height: '100%' }}
          />
        </main>
      </div>

      <DonateCard qrSrc={`${import.meta.env.BASE_URL}donate.png`} />
    </div>
  );
}
