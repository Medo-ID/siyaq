import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { disabledSites, getSpeechSettings, globalEnabled, isActiveOn, isSiteEnabled, setSiteEnabled, speechRate } from '@/utils/settings/settings';

describe('settings', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('is active everywhere by default', async () => {
    expect(await globalEnabled.getValue()).toBe(true);
    expect(await isActiveOn('example.com')).toBe(true);
  });

  it('disables and re-enables one site', async () => {
    await setSiteEnabled('example.com', false);
    expect(await isActiveOn('example.com')).toBe(false);
    expect(await isActiveOn('news.example.com')).toBe(true);

    await setSiteEnabled('example.com', true);
    expect(await isActiveOn('example.com')).toBe(true);
    expect(await disabledSites.getValue()).toEqual([]);
  });

  it('keeps site choices while disabled globally', async () => {
    await setSiteEnabled('example.com', false);
    await globalEnabled.setValue(false);
    expect(await isActiveOn('other.com')).toBe(false);

    await globalEnabled.setValue(true);
    expect(await isActiveOn('other.com')).toBe(true);
    expect(await isSiteEnabled('example.com')).toBe(false);
  });

  it('saves to local storage only', async () => {
    await globalEnabled.setValue(false);
    expect(await fakeBrowser.storage.local.get()).toEqual({ globalEnabled: false });
    expect(await fakeBrowser.storage.sync.get()).toEqual({});
  });
});

describe('speech settings', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('defaults to normal speed and on-device voices only', async () => {
    expect(await getSpeechSettings()).toEqual({ rate: 1, allowOnlineVoices: false, voiceName: '' });
  });

  it('keeps a stored rate within the allowed range', async () => {
    await speechRate.setValue(5);
    expect((await getSpeechSettings()).rate).toBe(2);
    await speechRate.setValue(Number.NaN);
    expect((await getSpeechSettings()).rate).toBe(1);
  });
});
