import { browser } from '#imports';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { isMostlyEnglish, pdfPage } from '@/utils/text/article';
import { joinLines } from '@/utils/text/lines';
import { applyLook } from '@/utils/settings/appearance';
import { sendMessage } from '@/utils/messages';
import { getLook } from '@/utils/settings/settings';
import { getSiteHostname } from '@/utils/settings/sites';

const find = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const container = find<HTMLDivElement>('container');
const message = find('message');
const fileInput = find<HTMLInputElement>('file');

const DOWNLOAD_HINT = 'This website does not let Siyaq open the PDF. Use the browser\'s viewer, or download it and drop the file here.';
/** About two hours of speech. */
const MAX_SPOKEN_PAGES = 100;

// Another site must not show this page inside its own.
if (window !== window.top) throw new Error('The reader does not run in a frame.');
applyLook(document.documentElement, await getLook());

pdfjs.GlobalWorkerOptions.workerSrc = '/pdf/pdf.worker.min.mjs';
// The viewer expects the library as a global.
Object.assign(globalThis, { pdfjsLib: pdfjs });
const { EventBus, PDFLinkService, PDFViewer } = await import('pdfjs-dist/legacy/web/pdf_viewer.mjs');

const eventBus = new EventBus();
const linkService = new PDFLinkService({ eventBus, externalLinkTarget: 2 });
// Selected text gets the browser's normal highlight, as on any page.
const viewer = new PDFViewer({ container, eventBus, linkService, enableSelectionRendering: false });
linkService.setViewer(viewer);

let loading: ReturnType<typeof pdfjs.getDocument> | undefined;

type Source = { data: ArrayBuffer | Uint8Array } | { url: string; withCredentials: true };

async function open(source: Source, name: string) {
  await loading?.destroy();
  loading = pdfjs.getDocument({
    ...source,
    standardFontDataUrl: '/pdf/standard_fonts/',
    wasmUrl: '/pdf/wasm/',
    // Draws pages on the graphics card, as Firefox's own viewer does.
    enableHWA: true,
  });
  try {
    const pdf = await loading.promise;
    linkService.setDocument(pdf);
    viewer.setDocument(pdf);
    message.hidden = true;
    find('listen').hidden = false;
    // Another file can still be dropped here, or opened from the popup.
    find('open').hidden = true;
    document.title = name;
    find('title').textContent = name;
  } catch (error) {
    const name = error instanceof Error ? error.name : '';
    if (name === 'ResponseException') throw error;
    const isLocked = name === 'PasswordException';
    showMessage(isLocked ? 'PDFs with a password are not supported yet.' : 'This file could not be opened as a PDF.');
  }
}

function showMessage(text: string) {
  message.textContent = text;
  message.hidden = false;
}

async function openUrl(url: string) {
  showMessage('Opening…');
  try {
    const name = decodeURIComponent(new URL(url).pathname.split('/').at(-1) || 'PDF');
    // Firefox lets this page read the address itself, so the first page can show while the rest arrives.
    if (import.meta.env.BROWSER === 'firefox') await open({ url, withCredentials: true }, name);
    else await open({ data: (await takeKeptPdf(url)) ?? (await download(url)) }, name);
    sessionStorage.removeItem(url);
  } catch {
    // In Chrome, only the PDF's own tab can read it. Going back there once hands us the file again, such as after a reload.
    if (import.meta.env.BROWSER === 'firefox' || sessionStorage.getItem(url)) return showMessage(DOWNLOAD_HINT);
    sessionStorage.setItem(url, 'tried');
    location.replace(url + location.hash);
  }
}

async function takeKeptPdf(url: string): Promise<Uint8Array | null> {
  const data = await sendMessage('takePdf', url);
  return data ? Uint8Array.from(atob(data), (character) => character.charCodeAt(0)) : null;
}

async function download(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url, { credentials: 'include' }).catch(() => fetch(url));
  if (!response.ok) throw new Error('Not available.');
  return response.arrayBuffer();
}

/** The text from the page on screen to the end. */
async function readPdf(): Promise<string | null> {
  const pdf = await loading?.promise;
  if (!pdf) return null;
  const first = viewer.currentPageNumber;
  const last = Math.min(pdf.numPages, first + MAX_SPOKEN_PAGES - 1);
  const pages: string[] = [];
  for (let number = first; number <= last; number++) {
    const { items } = await (await pdf.getPage(number)).getTextContent();
    const text = items.map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : '')).join('');
    // Page numbers stand alone on their line.
    pages.push(text.replace(/^\s*\d+\s*$/gm, ''));
  }
  const text = joinLines(pages.join('\n'));
  if (!isMostlyEnglish(text)) return null;
  find('page').title = last < pdf.numPages ? `Reads pages ${first} to ${last}` : '';
  return text;
}
pdfPage.siyaqReadPdf = readPdf;

async function openFile(file: File | undefined) {
  if (file) await open({ data: await file.arrayBuffer() }, file.name);
}

const showPage = () => (find('page').textContent = `${viewer.currentPageNumber} / ${viewer.pagesCount}`);
eventBus.on('pagesinit', () => {
  // The same size as the browser's own viewer.
  viewer.currentScaleValue = 'auto';
  // A link can point to a page, such as `#page=5`.
  if (location.hash) linkService.setHash(location.hash.slice(1));
  else container.scrollTop = 0;
  showPage();
});
eventBus.on('pagechanging', showPage);

/** The toolbar slides away while reading on, and comes back on scrolling up or pointing at the top. */
const toolbar = find('toolbar');
const showToolbar = (isShown: boolean) => toolbar.classList.toggle('-translate-y-full', !isShown);
let lastTop = 0;
container.addEventListener('scroll', () => {
  const top = container.scrollTop;
  if (Math.abs(top - lastTop) < 8) return;
  showToolbar(top < lastTop || top < toolbar.offsetHeight);
  lastTop = top;
});
window.addEventListener('pointermove', ({ clientY }) => {
  if (clientY < toolbar.offsetHeight / 2) showToolbar(true);
});

find('zoom-in').addEventListener('click', () => viewer.increaseScale());
find('zoom-out').addEventListener('click', () => viewer.decreaseScale());
// The content script on this page plays it, as it does for articles.
find('listen').addEventListener('click', () => void pdfPage.siyaqPlay?.());
find('open').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => openFile(fileInput.files?.[0]));
window.addEventListener('dragover', (event) => event.preventDefault());
window.addEventListener('drop', (event) => {
  event.preventDefault();
  void openFile(event.dataTransfer?.files[0]);
});

// Browsers don't run content scripts in extension pages, so this page loads ours itself.
const script = document.createElement('script');
script.src = browser.runtime.getURL('/content-scripts/content.js');
document.head.append(script);

const url = new URLSearchParams(location.search).get('file');
if (url && getSiteHostname(url)) {
  find('original').hidden = false;
  find('original').addEventListener('click', () => void sendMessage('openOriginalPdf', url));
  void openUrl(url);
}
