import { browser } from '#imports';
import { sendMessage } from '@/utils/messages';
import { ensureOffscreenPage } from '@/utils/engines/offscreen-page';
import { createEngineClient } from '@/utils/engines/worker-client';

export interface LocalModelInput {
  text: string;
  html: boolean;
}

export const createTranslationWorker = () => new Worker(browser.runtime.getURL('/translation-worker.js'));

export function createLocalModelRunner(): (text: string, html: boolean) => Promise<string> {
  if (!browser.offscreen) {
    const run = createEngineClient<LocalModelInput>(createTranslationWorker);
    return (text, html) => run({ text, html });
  }
  return async (text, html) => {
    await ensureOffscreenPage();
    return sendMessage('runLocalModel', { text, html });
  };
}
