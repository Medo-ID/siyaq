import { browser } from '#imports';
import { globalEnabled, isSiteEnabled, setSiteEnabled } from '@/utils/settings';
import { getSiteHostname } from '@/utils/sites';

const globalToggle = document.querySelector<HTMLInputElement>('#global-toggle')!;
const siteToggle = document.querySelector<HTMLInputElement>('#site-toggle')!;
const siteStatus = document.querySelector<HTMLElement>('#site-status')!;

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
