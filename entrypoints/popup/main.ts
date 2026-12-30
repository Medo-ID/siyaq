import { browser } from '#imports';
import { sendMessage } from '@/utils/messages';
import { applyLook } from '@/utils/settings/appearance';
import { getLook, getSpeechSettings, globalEnabled, isSiteEnabled, setSiteEnabled, speechRate } from '@/utils/settings/settings';
import { getSiteHostname, isPdfUrl } from '@/utils/settings/sites';

const UNREACHABLE = "Siyaq can't reach this page. If it was open before Siyaq was installed or updated, reload it.";

const globalToggle = document.querySelector<HTMLInputElement>('#global-toggle')!;
const siteToggle = document.querySelector<HTMLInputElement>('#site-toggle')!;
const siteStatus = document.querySelector<HTMLElement>('#site-status')!;
const rateInput = document.querySelector<HTMLInputElement>('#rate-input')!;
const rateValue = document.querySelector<HTMLOutputElement>('#rate-value')!;

const captureButton = document.querySelector<HTMLButtonElement>('#capture-button')!;
const articleButton = document.querySelector<HTMLButtonElement>('#article-button')!;
const settingsButton = document.querySelector<HTMLButtonElement>('#settings-button')!;
const note = document.querySelector<HTMLElement>('#note')!;
const pdfButton = document.querySelector<HTMLButtonElement>('#pdf-button')!;

applyLook(document.documentElement, await getLook());
const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
const hostname = getSiteHostname(tab?.url);

function updateSiteToggle() {
  siteToggle.disabled = hostname === null || !globalToggle.checked;
}

globalToggle.checked = await globalEnabled.getValue();
globalToggle.disabled = false;
siteToggle.checked = hostname !== null && (await isSiteEnabled(hostname));
siteStatus.textContent = hostname ?? 'Not available on this page';
updateSiteToggle();

globalToggle.addEventListener('change', async () => {
  updateSiteToggle();
  await globalEnabled.setValue(globalToggle.checked);
});

siteToggle.addEventListener('change', async () => {
  if (hostname) await setSiteEnabled(hostname, siteToggle.checked);
});

const showRate = () => (rateValue.value = `${Number(rateInput.value).toFixed(1)}×`);
const speech = await getSpeechSettings();
rateInput.value = String(speech.rate);
rateInput.disabled = false;
showRate();

rateInput.addEventListener('input', showRate);
rateInput.addEventListener('change', async () => {
  await speechRate.setValue(Number(rateInput.value));
});

const pdfUrl = isPdfUrl(tab?.url) ? tab!.url! : null;
if (pdfUrl) pdfButton.textContent = 'Read this PDF';
pdfButton.addEventListener('click', async () => {
  const query = pdfUrl ? `?${new URLSearchParams({ file: pdfUrl })}` : '';
  await browser.tabs.create({ url: browser.runtime.getURL('/reader.html') + query });
  window.close();
});

settingsButton.addEventListener('click', async () => {
  await browser.runtime.openOptionsPage();
  window.close();
});

articleButton.disabled = tab?.id === undefined;
articleButton.addEventListener('click', async () => {
  try {
    if (await sendMessage('readArticle', undefined, { tabId: tab!.id!, frameId: 0 })) window.close();
    else note.textContent = 'No English article was found on this page.';
  } catch {
    note.textContent = UNREACHABLE;
  }
});

captureButton.disabled = tab?.id === undefined;
captureButton.addEventListener('click', async () => {
  try {
    const image = await browser.tabs.captureVisibleTab({ format: 'png' });
    await sendMessage('startCapture', image, { tabId: tab!.id!, frameId: 0 });
    window.close();
  } catch {
    note.textContent = pdfUrl
      ? 'The browser blocks this here. Choose "Read this PDF" instead.'
      : UNREACHABLE;
  }
});
