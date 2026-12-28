import { browser } from '#imports';
import { sendMessage } from '../messages';
import { createEngineClient } from './engine-client';

export interface LocalModelInput {
  text: string;
  html: boolean;
}

export const createTranslationWorker = () => new Worker(browser.runtime.getURL('/translation-worker.js'));

let opening: Promise<void> | undefined;

/** Chrome's background cannot create workers, so a hidden page does it there. */
export async function ensureOffscreenPage(): Promise<void> {
  const pages = await browser.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
  if (pages.length > 0) return;
  opening ??= browser.offscreen
    .createDocument({
      url: '/offscreen.html',
      reasons: ['WORKERS'],
      justification: 'Runs the on-device translation and text recognition engines in workers.',
    })
    .finally(() => (opening = undefined));
  await opening;
}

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
