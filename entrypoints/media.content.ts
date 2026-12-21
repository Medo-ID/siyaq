import { defineContentScript } from '#imports';
import { createMediaLowering, parseLeaseMs } from '@/utils/media-lowering';
import { onMessage } from '@/utils/messages';

/** Volume only, in every frame of every page, including sites where the reader UI is turned off. */
export default defineContentScript({
  matches: ['*://*/*'],
  allFrames: true,

  main(ctx) {
    const lowering = createMediaLowering(document);

    onMessage('lowerMedia', ({ data }) => {
      const leaseMs = parseLeaseMs(data);
      if (leaseMs !== null) lowering.lower(leaseMs);
    });
    onMessage('restoreMedia', () => lowering.restore());
    ctx.onInvalidated(lowering.restore);
  },
});
