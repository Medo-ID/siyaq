import { browser } from '#imports';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { getSiteHostname } from '@/utils/sites';

const find = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const container = find<HTMLDivElement>('container');
const message = find('message');
const fileInput = find<HTMLInputElement>('file');

const DOWNLOAD_HINT = "This website doesn't let Siyaq open the PDF directly. Download it, then drop the file here.";

pdfjs.GlobalWorkerOptions.workerSrc = '/pdf/pdf.worker.min.mjs';
// The viewer expects the library as a global.
Object.assign(globalThis, { pdfjsLib: pdfjs });
const { EventBus, PDFLinkService, PDFViewer } = await import('pdfjs-dist/legacy/web/pdf_viewer.mjs');

const eventBus = new EventBus();
const linkService = new PDFLinkService({ eventBus, externalLinkTarget: 2 });
const viewer = new PDFViewer({ container, eventBus, linkService });
linkService.setViewer(viewer);

let loading: ReturnType<typeof pdfjs.getDocument> | undefined;

async function open(data: ArrayBuffer, name: string) {
  await loading?.destroy();
  loading = pdfjs.getDocument({ data, standardFontDataUrl: '/pdf/standard_fonts/', wasmUrl: '/pdf/wasm/' });
  try {
    const pdf = await loading.promise;
    linkService.setDocument(pdf);
    viewer.setDocument(pdf);
    message.hidden = true;
    document.title = name;
    find('title').textContent = name;
  } catch (error) {
    const isLocked = error instanceof Error && error.name === 'PasswordException';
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
    const response = await fetch(url, { credentials: 'include' }).catch(() => fetch(url));
    if (!response.ok) throw new Error('Not available.');
    const name = decodeURIComponent(new URL(url).pathname.split('/').at(-1) || 'PDF');
    await open(await response.arrayBuffer(), name);
  } catch {
    showMessage(DOWNLOAD_HINT);
  }
}

async function openFile(file: File | undefined) {
  if (file) await open(await file.arrayBuffer(), file.name);
}

const showPage = () => (find('page').textContent = `${viewer.currentPageNumber} / ${viewer.pagesCount}`);
eventBus.on('pagesinit', () => {
  viewer.currentScaleValue = 'page-width';
  if (viewer.currentScale > 1.5) viewer.currentScale = 1.5;
  showPage();
});
eventBus.on('pagechanging', showPage);

find('zoom-in').addEventListener('click', () => viewer.increaseScale());
find('zoom-out').addEventListener('click', () => viewer.decreaseScale());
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
if (url && getSiteHostname(url)) void openUrl(url);
