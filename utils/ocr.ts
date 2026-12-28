import { browser } from '#imports';
import { joinLines } from './lines';
import { sendMessage } from './messages';
import { createEngineClient } from './translation/engine-client';
import { ensureOffscreenPage } from './translation/local-model';

export const createOcrWorker = () => new Worker(browser.runtime.getURL('/ocr-worker.js'));

export function createOcrRunner(): (image: string) => Promise<string> {
  const recognize = browser.offscreen
    ? async (image: string) => {
        await ensureOffscreenPage();
        return sendMessage('runOcr', image);
      }
    : createEngineClient<string>(createOcrWorker);
  return async (image) => joinLines(await recognize(image));
}
