import { isCapturedImage } from '@/utils/ocr/captured-image';
import { onMessage } from '@/utils/messages';
import { createOcrWorker } from '@/utils/ocr/recognize-text';
import { createEngineClient } from '@/utils/engines/worker-client';
import { createTranslationWorker, type LocalModelInput } from '@/utils/translation/local-model';

const translate = createEngineClient<LocalModelInput>(createTranslationWorker);
const recognize = createEngineClient<string>(createOcrWorker);

onMessage('runLocalModel', ({ data, sender }) => {
  const isFromPage = sender.tab !== undefined;
  if (isFromPage || typeof data.text !== 'string' || typeof data.html !== 'boolean') {
    throw new Error('Invalid message.');
  }
  return translate({ text: data.text, html: data.html });
});

onMessage('runOcr', ({ data, sender }) => {
  if (sender.tab !== undefined || !isCapturedImage(data)) throw new Error('Invalid message.');
  return recognize(data);
});
