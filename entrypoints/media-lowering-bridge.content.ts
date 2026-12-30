import { defineContentScript } from '#imports';
import { LOWER_EVENT, RESTORE_EVENT } from '@/utils/audio/media-lowering';
import { onMessage, sendMessage } from '@/utils/messages';

/**
 * Passes the background's messages to `media-lowering.content.ts`, in every frame of every page,
 * including sites where the reader UI is turned off.
 */
export default defineContentScript({
  matches: ['*://*/*'],
  allFrames: true,
  runAt: 'document_start',

  main(ctx) {
    const lower = () => document.dispatchEvent(new CustomEvent(LOWER_EVENT));
    const restore = () => document.dispatchEvent(new CustomEvent(RESTORE_EVENT));

    onMessage('lowerMedia', () => void lower());
    onMessage('restoreMedia', () => void restore());
    ctx.onInvalidated(restore);

    sendMessage('isSpeaking')
      .then((speaking) => {
        if (speaking === true) lower();
      })
      .catch(() => {});
  },
});
