import { browser } from '#imports';
import { allowOnlineVoices, getSpeechSettings, globalEnabled, isSiteEnabled, setSiteEnabled, speechRate } from '@/utils/settings';
import { getSiteHostname } from '@/utils/sites';

const globalToggle = document.querySelector<HTMLInputElement>('#global-toggle')!;
const siteToggle = document.querySelector<HTMLInputElement>('#site-toggle')!;
const siteStatus = document.querySelector<HTMLElement>('#site-status')!;
const rateInput = document.querySelector<HTMLInputElement>('#rate-input')!;
const rateValue = document.querySelector<HTMLOutputElement>('#rate-value')!;
const onlineVoicesToggle = document.querySelector<HTMLInputElement>('#online-voices-toggle')!;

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
