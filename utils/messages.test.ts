import { beforeEach, describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import background from '@/entrypoints/background';
import { setSiteEnabled } from './settings';

const ask = (url?: string) =>
  new Promise((resolve) => {
    void fakeBrowser.runtime.onMessage.trigger({ id: 1, type: 'isActive', timestamp: 0 }, { url }, resolve);
  });

describe('isActive message', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('answers for the page that asked', async () => {
    background.main();
    await setSiteEnabled('off.com', false);
    expect(await ask('https://on.com/page')).toEqual({ res: true });
    expect(await ask('https://off.com/page')).toEqual({ res: false });
    expect(await ask(undefined)).toEqual({ res: false });
  });
});
