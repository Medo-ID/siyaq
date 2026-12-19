import { onMessage } from '@/utils/messages';
import { createEngineClient } from '@/utils/translation/engine-client';
import { createTranslationWorker } from '@/utils/translation/local-model';

const translate = createEngineClient(createTranslationWorker);

onMessage('runLocalModel', ({ data, sender }) => {
  const isFromPage = sender.tab !== undefined;
  if (isFromPage || typeof data.text !== 'string' || typeof data.html !== 'boolean') {
    throw new Error('Invalid message.');
  }
  return translate(data.text, data.html);
});
