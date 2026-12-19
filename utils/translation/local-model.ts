import { browser } from '#imports';
import { sendMessage } from '../messages';
import { createEngineClient } from './engine-client';

export const createTranslationWorker = () => new Worker(browser.runtime.getURL('/translation-worker.js'));

let opening: Promise<void> | undefined;

/** Chrome's background cannot create workers, so a hidden page does it there. */
async function ensureOffscreenPage(): Promise<void> {
  const pages = await browser.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
  if (pages.length > 0) return;
  opening ??= browser.offscreen
    .createDocument({
      url: '/offscreen.html',
      reasons: ['WORKERS'],
      justification: 'Runs the on-device translation engine in a worker.',
    })
    .finally(() => (opening = undefined));
  await opening;
}

export function createLocalModelRunner(): (text: string, html: boolean) => Promise<string> {
  if (!browser.offscreen) return createEngineClient(createTranslationWorker);
  return async (text, html) => {
    await ensureOffscreenPage();
    return sendMessage('runLocalModel', { text, html });
  };
}
