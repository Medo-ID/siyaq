import { storage } from '#imports';
import { withSiteEnabled } from './sites';
import { DEFAULT_SPEECH_SETTINGS, type SpeechSettings } from './speech/provider';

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

export const MIN_SPEECH_RATE = 0.5;
export const MAX_SPEECH_RATE = 2;

export const speechRate = storage.defineItem<number>('local:speechRate', {
  fallback: DEFAULT_SPEECH_SETTINGS.rate,
});

export const allowOnlineVoices = storage.defineItem<boolean>('local:allowOnlineVoices', {
  fallback: DEFAULT_SPEECH_SETTINGS.allowOnlineVoices,
});

export async function getSpeechSettings(): Promise<SpeechSettings> {
  const rate = await speechRate.getValue();
  return {
    rate: Number.isFinite(rate) ? Math.min(MAX_SPEECH_RATE, Math.max(MIN_SPEECH_RATE, rate)) : DEFAULT_SPEECH_SETTINGS.rate,
    allowOnlineVoices: (await allowOnlineVoices.getValue()) === true,
  };
}
