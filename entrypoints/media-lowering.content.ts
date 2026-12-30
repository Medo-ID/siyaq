import { defineContentScript } from '#imports';
import { createMediaLowering, LOWER_EVENT, RESTORE_EVENT } from '@/utils/audio/media-lowering';

/**
 * Runs in the page's own world, so it can reach the page's players. It has no access to the extension
 * and receives no user data. WXT's `injectScript` would start too late in Firefox's Manifest V2.
 */
export default defineContentScript({
  matches: ['*://*/*'],
  allFrames: true,
  runAt: 'document_start',
  world: 'MAIN',

  main() {
    const lowering = createMediaLowering(document);
    document.addEventListener(LOWER_EVENT, lowering.lower);
    document.addEventListener(RESTORE_EVENT, lowering.restore);
  },
});
