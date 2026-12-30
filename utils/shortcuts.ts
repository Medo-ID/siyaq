import { browser } from '#imports';
import { sendMessage } from './messages';
import { globalEnabled } from '@/utils/settings/settings';

/** Runs in the background. The key combinations are in `wxt.config.ts`, and users can change them. */
export function registerCommands() {
  browser.commands?.onCommand.addListener(async (command, commandTab) => {
    const tab = commandTab ?? (await browser.tabs.query({ active: true, currentWindow: true }))[0];
    if (command === 'toggle') await globalEnabled.setValue(!(await globalEnabled.getValue()));
    if (tab?.id === undefined) return;

    const sent =
      command === 'read-article'
        ? sendMessage('readArticle', undefined, { tabId: tab.id, frameId: 0 })
        : sendMessage('runCommand', command === 'toggle' ? 'refresh' : command === 'listen' ? 'listen' : 'translate', tab.id);
    // Browser pages, and tabs opened before install, have no content script.
    await Promise.resolve(sent).catch(() => {});
  });

  const showState = (isOn: boolean) => {
    const action = browser.action ?? browser.browserAction;
    void action?.setBadgeText({ text: isOn ? '' : 'OFF' });
    void action?.setBadgeBackgroundColor({ color: '#71717a' });
  };
  void globalEnabled.getValue().then(showState);
  globalEnabled.watch(showState);
}
