export const LOWERED_SHARE = 0.25;
/** How long media stays lowered without a renewal from the background. */
export const LOWERING_LEASE_MS = 5000;
/** How often a speaking tab renews the lease, well inside it. */
export const SPEAKING_HEARTBEAT_MS = 2000;
const MAX_LEASE_MS = 60_000;

export function parseLeaseMs(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= MAX_LEASE_MS ? value : null;
}

/**
 * Lowers this document's <audio> and <video> elements while speech plays, then restores them.
 * Restores by itself when the lease runs out, so a lost background or closed reading tab
 * never leaves audio lowered.
 */
export function createMediaLowering(doc: Pick<Document, 'querySelectorAll' | 'addEventListener' | 'removeEventListener'>) {
  const lowered = new Map<HTMLMediaElement, { original: number; lowered: number }>();
  let leaseTimer: ReturnType<typeof setTimeout> | undefined;

  function lowerElement(media: HTMLMediaElement) {
    if (lowered.has(media)) return;
    const volumes = { original: media.volume, lowered: media.volume * LOWERED_SHARE };
    lowered.set(media, volumes);
    media.volume = volumes.lowered;
  }

  // `play` doesn't bubble, but capture listeners still see it, so this catches media that starts during speech.
  function onPlay({ target }: Event) {
    if ((target as Element | null)?.matches?.('audio, video')) lowerElement(target as HTMLMediaElement);
  }

  function lower(leaseMs: number) {
    doc.addEventListener('play', onPlay, true);
    for (const media of doc.querySelectorAll<HTMLMediaElement>('audio, video')) lowerElement(media);
    clearTimeout(leaseTimer);
    leaseTimer = setTimeout(restore, leaseMs);
  }

  function restore() {
    clearTimeout(leaseTimer);
    doc.removeEventListener('play', onPlay, true);
    for (const [media, volumes] of lowered) {
      // If someone changed the volume meanwhile, keep their choice.
      if (Math.abs(media.volume - volumes.lowered) < 0.001) media.volume = volumes.original;
    }
    lowered.clear();
  }

  return { lower, restore };
}
