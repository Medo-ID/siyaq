import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import background from '@/entrypoints/background';
import { setSiteEnabled, showIcons } from '@/utils/settings/settings';

const ask = (url?: string) =>
  new Promise((resolve) => {
    void fakeBrowser.runtime.onMessage.trigger({ id: 1, type: 'readerSettings', timestamp: 0 }, { url }, resolve);
  });

describe('readerSettings message', () => {
  beforeEach(() => {
    fakeBrowser.reset();
    // The fake browser has no shortcuts.
    vi.spyOn(fakeBrowser.commands.onCommand, 'addListener').mockImplementation(() => {});
  });

  it('answers for the page that asked', async () => {
    background.main();
    await setSiteEnabled('off.com', false);
    expect(await ask('https://on.com/page')).toMatchObject({ res: { showIcons: true, theme: 'auto', textSize: 'normal' } });
    expect(await ask('https://off.com/page')).toMatchObject({ res: { showIcons: false } });
    expect(await ask(undefined)).toMatchObject({ res: { showIcons: false } });
    await showIcons.setValue(false);
    expect(await ask('https://on.com/page')).toMatchObject({ res: { showIcons: false } });
  });
});
