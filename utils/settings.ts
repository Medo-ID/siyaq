import { storage } from '#imports';
import { withSiteEnabled } from './sites';

export const globalEnabled = storage.defineItem<boolean>('local:globalEnabled', {
  fallback: true,
});

export const disabledSites = storage.defineItem<string[]>('local:disabledSites', {
  fallback: [],
});

export async function isSiteEnabled(hostname: string): Promise<boolean> {
  return !(await disabledSites.getValue()).includes(hostname);
}

export async function setSiteEnabled(hostname: string, enabled: boolean): Promise<void> {
  const sites = await disabledSites.getValue();
  await disabledSites.setValue(withSiteEnabled(sites, hostname, enabled));
}

export async function isActiveOn(hostname: string): Promise<boolean> {
  return (await globalEnabled.getValue()) && (await isSiteEnabled(hostname));
}
