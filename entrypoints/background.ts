import { browser, defineBackground } from '#imports';
import { createLoweringRelay } from '@/utils/lowering-relay';
import { LOWERING_LEASE_MS } from '@/utils/media-lowering';
import { onMessage, sendMessage } from '@/utils/messages';
import { getSpeechSettings, isActiveOn } from '@/utils/settings';
import { getSiteHostname } from '@/utils/sites';
import { createLocalModelRunner } from '@/utils/translation/local-model';
import { createLocalProvider } from '@/utils/translation/local-provider';
import { createSelectionTranslator, parseTranslationRequest } from '@/utils/translation/translate-selection';

export default defineBackground(() => {
  const translateSelection = createSelectionTranslator(createLocalProvider(createLocalModelRunner()));

  onMessage('isActive', async ({ sender }) => {
    const hostname = getSiteHostname(sender.url);
    return hostname !== null && (await isActiveOn(hostname));
  });

  onMessage('translate', ({ data }) => {
    const request = parseTranslationRequest(data);
    return request ? translateSelection(request) : { kind: 'error', reason: 'failed' };
  });

  onMessage('speechSettings', () => getSpeechSettings());

  const lowering = createLoweringRelay(broadcastToTabs);
  onMessage('speaking', ({ sender }) => {
    if (sender.tab?.id !== undefined) lowering.speaking(sender.tab.id);
  });
  onMessage('speechEnded', ({ sender }) => {
    if (sender.tab?.id !== undefined) lowering.ended(sender.tab.id);
  });
});

/** Tab ids need no `tabs` permission, and a message to a tab reaches all its frames. */
async function broadcastToTabs(action: 'lower' | 'restore') {
  const tabs = await browser.tabs.query({});
  for (const { id } of tabs) {
    if (id === undefined) continue;
    const sent = action === 'lower' ? sendMessage('lowerMedia', LOWERING_LEASE_MS, id) : sendMessage('restoreMedia', undefined, id);
    // Restricted pages and tabs opened before install have no media script.
    sent.catch(() => {});
  }
}
