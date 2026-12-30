import { browser, defineBackground, type Browser } from '#imports';
import { isCapturedImage } from '@/utils/ocr/captured-image';
import { createLoweringRelay } from '@/utils/audio/lowering-relay';
import { onMessage, sendMessage } from '@/utils/messages';
import { createOcrRunner } from '@/utils/ocr/recognize-text';
import { registerPdfTabs } from '@/utils/pdf-tabs';
import { getLook, getSpeechSettings, globalEnabled, isActiveOn, showIcons } from '@/utils/settings/settings';
import { registerCommands } from '@/utils/shortcuts';
import { getSiteHostname } from '@/utils/settings/sites';
import { createLocalModelRunner } from '@/utils/translation/local-model';
import { createLocalProvider } from '@/utils/translation/local-provider';
import { createSelectionTranslator, parseTranslationRequest } from '@/utils/translation/translate-selection';

export default defineBackground(() => {
  const translateSelection = createSelectionTranslator(createLocalProvider(createLocalModelRunner()));

  onMessage('readerSettings', async ({ sender }) => ({
    showIcons: (await isActiveFor(sender)) && (await showIcons.getValue()),
    ...(await getLook()),
  }));

  registerPdfTabs();
  registerCommands();

  onMessage('translate', ({ data }) => {
    const request = parseTranslationRequest(data);
    return request ? translateSelection(request) : { kind: 'error', reason: 'failed' };
  });

  const readImage = createOcrRunner();
  onMessage('readImage', ({ data }) => {
    if (!isCapturedImage(data)) throw new Error('Invalid message.');
    return readImage(data);
  });

  onMessage('speechSettings', () => getSpeechSettings());

  const lowering = createLoweringRelay(broadcastToTabs);
  onMessage('speaking', ({ sender }) => {
    if (sender.tab?.id !== undefined) lowering.speaking(sender.tab.id);
  });
  onMessage('speechEnded', ({ sender }) => {
    if (sender.tab?.id !== undefined) lowering.ended(sender.tab.id);
  });
  onMessage('isSpeaking', () => lowering.isSpeaking());
});

async function isActiveFor(sender: Browser.runtime.MessageSender): Promise<boolean> {
  if (sender.url?.startsWith(browser.runtime.getURL('/reader.html'))) return globalEnabled.getValue();
  const hostname = await getPageHostname(sender);
  return hostname !== null && (await isActiveOn(hostname));
}

/** The site in the address bar, also for a frame from another site, such as an embedded notebook. */
async function getPageHostname({ tab, frameId, url }: Browser.runtime.MessageSender): Promise<string | null> {
  if (frameId && tab?.id !== undefined) {
    const hostname = await sendMessage('pageHostname', undefined, { tabId: tab.id, frameId: 0 }).catch(() => null);
    if (typeof hostname === 'string' && hostname) return hostname;
  }
  return getSiteHostname(url);
}

/** Tab ids need no `tabs` permission, and a message to a tab reaches all its frames. */
async function broadcastToTabs(action: 'lower' | 'restore') {
  const tabs = await browser.tabs.query({});
  for (const { id } of tabs) {
    if (id === undefined) continue;
    const sent = sendMessage(action === 'lower' ? 'lowerMedia' : 'restoreMedia', undefined, id);
    // Restricted pages and tabs opened before install have no media script.
    sent.catch(() => {});
  }
}
