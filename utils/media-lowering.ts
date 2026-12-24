export const LOWERED_SHARE = 0.15;
/** How long media stays lowered without a renewal from the background. */
export const LOWERING_LEASE_MS = 5000;
/** How often a speaking tab renews the lease, well inside it. */
export const SPEAKING_HEARTBEAT_MS = 2000;
/** Sent by our isolated content script to the page-world one. They carry no data, because the page can see them. */
export const LOWER_EVENT = 'siyaq:lower';
export const RESTORE_EVENT = 'siyaq:restore';

type MediaPrototype = Pick<HTMLMediaElement, 'volume' | 'play'>;

/**
 * Lowers media while speech plays, then restores it. Runs in the page's own world, where it wraps
 * `volume` and `play`. A volume the page sets during speech is therefore lowered before it is heard,
 * and players that never attach their element to the page (such as Spotify's) are found when they play.
 * The page keeps seeing its own volume, so it never saves the lowered one.
 *
 * Restores by itself when the lease runs out, so a lost background or closed reading tab
 * never leaves audio lowered.
 */
export function createMediaLowering(
  doc: Pick<Document, 'querySelectorAll' | 'addEventListener' | 'removeEventListener'>,
  prototype: MediaPrototype = HTMLMediaElement.prototype,
) {
  const nativeVolume = Object.getOwnPropertyDescriptor(prototype, 'volume')!;
  const nativePlay = Object.getOwnPropertyDescriptor(prototype, 'play')!;
  const getVolume = (media: HTMLMediaElement): number => nativeVolume.get!.call(media);
  const setVolume = (media: HTMLMediaElement, volume: number) => nativeVolume.set!.call(media, volume);

  /** Everything that has played, held weakly so removed players can still be freed. */
  const played = new Set<WeakRef<HTMLMediaElement>>();
  const seen = new WeakSet<HTMLMediaElement>();
  /** The volume each lowered element should have after speech. */
  const lowered = new Map<HTMLMediaElement, number>();
  let isLowering = false;
  let leaseTimer: ReturnType<typeof setTimeout> | undefined;

  function setLowered(media: HTMLMediaElement, volume: number) {
    lowered.set(media, volume);
    setVolume(media, volume * LOWERED_SHARE);
  }

  function lowerNew(media: HTMLMediaElement) {
    if (!lowered.has(media)) setLowered(media, getVolume(media));
  }

  function onBeforePlay(media: HTMLMediaElement) {
    if (!seen.has(media)) {
      seen.add(media);
      played.add(new WeakRef(media));
    }
    if (isLowering) lowerNew(media);
  }

  const wrapped = {
    get volume() {
      const media = this as unknown as HTMLMediaElement;
      const volume = getVolume(media);
      return lowered.get(media) ?? volume;
    },
    set volume(value: number) {
      const media = this as unknown as HTMLMediaElement;
      const volume = Number(value);
      if (lowered.has(media) && volume >= 0 && volume <= 1) setLowered(media, volume);
      // Also throws the browser's own error for a wrong value.
      else setVolume(media, value);
    },
    play(...args: []) {
      const media = this as unknown as HTMLMediaElement;
      if (media instanceof (prototype.constructor as typeof HTMLMediaElement)) onBeforePlay(media);
      return nativePlay.value.apply(media, args);
    },
  };
  const { get, set } = Object.getOwnPropertyDescriptor(wrapped, 'volume')!;
  Object.defineProperty(prototype, 'volume', { ...nativeVolume, get, set });
  Object.defineProperty(prototype, 'play', { ...nativePlay, value: wrapped.play });

  // Catches media started by `autoplay` or the browser's own controls. Media events don't bubble, but can be captured.
  function onPlay({ target }: Event) {
    if ((target as Element | null)?.matches?.('audio, video')) onBeforePlay(target as HTMLMediaElement);
  }

  /** The browser's own volume slider doesn't go through the wrapped `volume`. */
  function onVolumeChange({ target }: Event) {
    const media = target as HTMLMediaElement;
    const volume = lowered.get(media);
    if (volume === undefined) return;
    const actual = getVolume(media);
    if (Math.abs(actual - volume * LOWERED_SHARE) > 0.001) setLowered(media, actual);
  }

  function lower() {
    isLowering = true;
    doc.addEventListener('play', onPlay, true);
    doc.addEventListener('volumechange', onVolumeChange, true);
    for (const media of doc.querySelectorAll<HTMLMediaElement>('audio, video')) lowerNew(media);
    for (const ref of played) {
      const media = ref.deref();
      if (media) lowerNew(media);
      else played.delete(ref);
    }
    clearTimeout(leaseTimer);
    leaseTimer = setTimeout(restore, LOWERING_LEASE_MS);
  }

  function restore() {
    isLowering = false;
    clearTimeout(leaseTimer);
    doc.removeEventListener('play', onPlay, true);
    doc.removeEventListener('volumechange', onVolumeChange, true);
    for (const [media, volume] of lowered) setVolume(media, volume);
    lowered.clear();
  }

  return { lower, restore };
}
