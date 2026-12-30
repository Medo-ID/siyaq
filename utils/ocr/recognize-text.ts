import { browser } from '#imports';
import { joinLines } from '@/utils/text/lines';
import { sendMessage } from '@/utils/messages';
import { createEngineClient } from '@/utils/engines/worker-client';
import { ensureOffscreenPage } from '@/utils/engines/offscreen-page';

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
