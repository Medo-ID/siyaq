import { describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import type { Browser } from 'wxt/browser';
import background from '@/entrypoints/background';

const send = (type: string, tab?: Browser.tabs.Tab) =>
  new Promise((resolve) => {
    void fakeBrowser.runtime.onMessage.trigger({ id: 1, type, timestamp: 0 }, { tab }, resolve);
  });

describe('lowering audio in every tab', () => {
  it('lowers every tab while one speaks, then restores, ignoring senders that are not tabs', async () => {
    fakeBrowser.reset();
    // The fake browser has no shortcuts.
    vi.spyOn(fakeBrowser.commands.onCommand, 'addListener').mockImplementation(() => {});
    const sent = vi.spyOn(fakeBrowser.tabs, 'sendMessage').mockResolvedValue(undefined);
    const reading = await fakeBrowser.tabs.create({});
    const other = await fakeBrowser.tabs.create({});
    const tabCount = (await fakeBrowser.tabs.query({})).length;
    const typesSentTo = (tabId: number) =>
      sent.mock.calls.filter(([id]) => id === tabId).map(([, message]) => (message as { type: string }).type);
    background.main();

    await send('speaking');
    expect(sent).not.toHaveBeenCalled();

    await send('speaking', reading);
    await vi.waitFor(() => expect(sent).toHaveBeenCalledTimes(tabCount));
    expect(sent).toHaveBeenCalledWith(other.id, expect.objectContaining({ type: 'lowerMedia' }), undefined, expect.any(Function));

    await send('speechEnded', reading);
    await vi.waitFor(() => expect(sent).toHaveBeenCalledTimes(tabCount * 2));
    expect(typesSentTo(reading.id!)).toEqual(['lowerMedia', 'restoreMedia']);
    expect(typesSentTo(other.id!)).toEqual(['lowerMedia', 'restoreMedia']);
  });
});
