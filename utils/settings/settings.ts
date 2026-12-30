import { storage } from '#imports';
import { withSiteEnabled } from './sites';
import { DEFAULT_SPEECH_SETTINGS, type SpeechSettings } from '@/utils/speech/provider';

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

export const voiceName = storage.defineItem<string>('local:voiceName', {
  fallback: DEFAULT_SPEECH_SETTINGS.voiceName,
});

export async function getSpeechSettings(): Promise<SpeechSettings> {
  const rate = await speechRate.getValue();
  return {
    rate: Number.isFinite(rate) ? Math.min(MAX_SPEECH_RATE, Math.max(MIN_SPEECH_RATE, rate)) : DEFAULT_SPEECH_SETTINGS.rate,
    allowOnlineVoices: (await allowOnlineVoices.getValue()) === true,
    voiceName: await voiceName.getValue(),
  };
}

/** Off means only the keyboard shortcuts act on a selection. */
export const showIcons = storage.defineItem<boolean>('local:showIcons', { fallback: true });

export const openPdfs = storage.defineItem<boolean>('local:openPdfs', { fallback: true });

export const THEMES = ['auto', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];
export const theme = storage.defineItem<Theme>('local:theme', { fallback: 'auto' });

export const TEXT_SIZES = { small: 0.9, normal: 1, large: 1.2, largest: 1.4 } as const;
export type TextSize = keyof typeof TEXT_SIZES;
export const textSize = storage.defineItem<TextSize>('local:textSize', { fallback: 'normal' });

export interface Look {
  theme: Theme;
  textSize: TextSize;
}

export async function getLook(): Promise<Look> {
  return { theme: await theme.getValue(), textSize: await textSize.getValue() };
}
