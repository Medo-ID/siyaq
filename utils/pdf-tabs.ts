import { browser } from '#imports';
import { onMessage } from './messages';
import { isActiveOn, openPdfs } from '@/utils/settings/settings';
import { getSiteHostname, isPdfResponse } from '@/utils/settings/sites';

export interface KeptPdf {
  url: string;
  data: string;
}

const withoutHash = (url: string) => url.replace(/#.*$/, '');

/** The part after `#`, such as a page number, stays readable for the reader page. */
export function getReaderUrl(pdfUrl: string): string {
  const hash = pdfUrl.slice(withoutHash(pdfUrl).length);
  return `${browser.runtime.getURL('/reader.html')}?${new URLSearchParams({ file: withoutHash(pdfUrl) })}${hash}`;
}

/** Runs in the background. Opens PDF tabs in our reader page, where text can be selected and translated. */
export function registerPdfTabs() {
  // Tabs where the user asked for the browser's own viewer, until they show another PDF.
  const originals = new Map<number, string>();
  let kept: KeptPdf | undefined;

  async function shouldOpen(url: string, tabId: number): Promise<boolean> {
    if (originals.get(tabId) === withoutHash(url)) return false;
    originals.delete(tabId);
    const hostname = getSiteHostname(url);
    return hostname !== null && (await openPdfs.getValue()) && (await isActiveOn(hostname));
  }

  // Only the Firefox version asks for this permission.
  if (import.meta.env.BROWSER === 'firefox') {
    browser.webRequest.onHeadersReceived.addListener(
      // @ts-expect-error Chrome's types do not know that Firefox accepts a promise here.
      async ({ url, tabId, method, responseHeaders = [] }) => {
        const read = (name: string) => responseHeaders.find((header) => header.name.toLowerCase() === name)?.value ?? '';
        if (method !== 'GET' || !isPdfResponse(read('content-type'), read('content-disposition'))) return {};
        return (await shouldOpen(url, tabId)) ? { redirectUrl: getReaderUrl(url) } : {};
      },
      { urls: ['*://*/*'], types: ['main_frame'] },
      ['blocking', 'responseHeaders'],
    );
  }

  // Chrome: our content script runs in the tab of a PDF, and asks these itself.
  onMessage('shouldOpenPdf', ({ data: url, sender }) => {
    return typeof url === 'string' && sender.tab?.id !== undefined && shouldOpen(url, sender.tab.id);
  });
  onMessage('keepPdf', ({ data }) => {
    kept = { url: withoutHash(data.url), data: data.data };
  });
  onMessage('takePdf', ({ data: url }) => {
    const pdf = kept?.url === url ? kept.data : null;
    kept = undefined;
    return pdf;
  });

  onMessage('openOriginalPdf', async ({ data: url, sender }) => {
    if (sender.tab?.id === undefined || getSiteHostname(url) === null) return;
    originals.set(sender.tab.id, withoutHash(url));
    await browser.tabs.update(sender.tab.id, { url });
  });
}
