import { browser } from '#imports';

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
