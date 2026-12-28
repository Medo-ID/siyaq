import { browser } from '#imports';
import { sendMessage } from '@/utils/messages';
import { allowOnlineVoices, getSpeechSettings, globalEnabled, isSiteEnabled, setSiteEnabled, speechRate } from '@/utils/settings';
import { getSiteHostname, isPdfUrl } from '@/utils/sites';

const globalToggle = document.querySelector<HTMLInputElement>('#global-toggle')!;
const siteToggle = document.querySelector<HTMLInputElement>('#site-toggle')!;
const siteStatus = document.querySelector<HTMLElement>('#site-status')!;
const rateInput = document.querySelector<HTMLInputElement>('#rate-input')!;
const rateValue = document.querySelector<HTMLOutputElement>('#rate-value')!;
const onlineVoicesToggle = document.querySelector<HTMLInputElement>('#online-voices-toggle')!;

const captureButton = document.querySelector<HTMLButtonElement>('#capture-button')!;
const captureNote = document.querySelector<HTMLElement>('#capture-note')!;
const pdfButton = document.querySelector<HTMLButtonElement>('#pdf-button')!;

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
onlineVoicesToggle.checked = speech.allowOnlineVoices;
onlineVoicesToggle.disabled = false;

rateInput.addEventListener('input', showRate);
rateInput.addEventListener('change', async () => {
  await speechRate.setValue(Number(rateInput.value));
});

onlineVoicesToggle.addEventListener('change', async () => {
  await allowOnlineVoices.setValue(onlineVoicesToggle.checked);
});

const pdfUrl = isPdfUrl(tab?.url) ? tab!.url! : null;
if (pdfUrl) pdfButton.textContent = 'Read this PDF';
pdfButton.addEventListener('click', async () => {
  const query = pdfUrl ? `?${new URLSearchParams({ file: pdfUrl })}` : '';
  await browser.tabs.create({ url: browser.runtime.getURL('/reader.html') + query });
  window.close();
});

captureButton.disabled = tab?.id === undefined;
captureButton.addEventListener('click', async () => {
  try {
    const image = await browser.tabs.captureVisibleTab({ format: 'png' });
    await sendMessage('startCapture', image, tab!.id!);
    window.close();
  } catch {
    captureNote.textContent = pdfUrl
      ? 'The browser blocks this here. Choose "Read this PDF" instead.'
      : 'This page can\'t be captured. If it was open before Siyaq was installed or updated, reload it.';
  }
});
