import { defineBackground } from '#imports';
import { onMessage } from '@/utils/messages';
import { isActiveOn } from '@/utils/settings';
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
});
