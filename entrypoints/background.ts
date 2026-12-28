import { browser, defineBackground } from '#imports';
import { isCapturedImage } from '@/utils/captured-image';
import { createLoweringRelay } from '@/utils/lowering-relay';
import { onMessage, sendMessage } from '@/utils/messages';
import { createOcrRunner } from '@/utils/ocr';
import { getSpeechSettings, isActiveOn } from '@/utils/settings';
import { getSiteHostname } from '@/utils/sites';
import { createLocalModelRunner } from '@/utils/translation/local-model';
import { createLocalProvider } from '@/utils/translation/local-provider';
import { createSelectionTranslator, parseTranslationRequest } from '@/utils/translation/translate-selection';

export default defineBackground(() => {
  const translateSelection = createSelectionTranslator(createLocalProvider(createLocalModelRunner()));

  onMessage('isActive', async ({ sender }) => {
    if (sender.url?.startsWith(browser.runtime.getURL('/reader.html'))) return true;
    const hostname = getSiteHostname(sender.url);
    return hostname !== null && (await isActiveOn(hostname));
  });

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
