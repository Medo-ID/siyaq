import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMediaLowering } from '@/utils/audio/media-lowering';

/** Each test gets its own class, because lowering wraps the prototype. `heard` is the real volume. */
function setUp() {
  class FakeMedia {
    heard: number;
    constructor(volume = 1) {
      this.heard = volume;
    }
    get volume() {
      return this.heard;
    }
    set volume(value: number) {
      if (!(value >= 0 && value <= 1)) throw new RangeError('volume');
      this.heard = value;
    }
    play() {
      return Promise.resolve();
    }
    matches(selector: string) {
      return selector === 'audio, video';
    }
  }
  const attached: FakeMedia[] = [];
  const listeners = new Map<(event: Event) => void, string>();
  const doc = {
    querySelectorAll: () => attached,
    addEventListener: (type: string, listener: (event: Event) => void) => listeners.set(listener, type),
    removeEventListener: (_type: string, listener: (event: Event) => void) => listeners.delete(listener),
  };
  const fire = (type: string, target: unknown) =>
    listeners.forEach((listenerType, listener) => {
      if (listenerType === type) listener({ target } as unknown as Event);
    });
  const lowering = createMediaLowering(doc as unknown as Document, FakeMedia.prototype as unknown as HTMLMediaElement);
  const attach = (volume: number) => {
    const media = new FakeMedia(volume);
    attached.push(media);
    return media;
  };
  return { FakeMedia, attach, fire, listeners, lowering };
}

describe('createMediaLowering', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('lowers to 15% and restores the original volume', () => {
    const { attach, lowering, listeners } = setUp();
    const media = [attach(1), attach(0.4)];
    lowering.lower();
    lowering.lower();
    expect(media.map((m) => m.heard)).toEqual([0.15, 0.06]);
    lowering.restore();
    expect(media.map((m) => m.heard)).toEqual([1, 0.4]);
    expect(listeners.size).toBe(0);
  });

  it('never lets a volume set during speech be heard, then applies it', () => {
    const { attach, lowering } = setUp();
    const media = attach(1);
    lowering.lower();
    for (const volume of [0.4, 1, 0.8]) {
      media.volume = volume;
      expect(media.heard).toBeCloseTo(volume * 0.15);
    }
    lowering.restore();
    expect(media.heard).toBe(0.8);
  });

  it('shows the page its own volume, so it never saves the lowered one', () => {
    const { attach, lowering } = setUp();
    const media = attach(0.8);
    lowering.lower();
    expect(media.volume).toBe(0.8);
    media.volume = 0.5;
    expect(media.volume).toBe(0.5);
  });

  it('lowers a player that is not attached to the page', () => {
    const { FakeMedia, lowering } = setUp();
    const playing = new FakeMedia(1);
    void playing.play();
    lowering.lower();
    expect(playing.heard).toBe(0.15);
    const next = new FakeMedia(0.8);
    void next.play();
    expect(next.heard).toBeCloseTo(0.12);
    lowering.restore();
    expect([playing.heard, next.heard]).toEqual([1, 0.8]);
  });

  it('lowers media started by autoplay, and ignores other targets', () => {
    const { FakeMedia, fire, lowering } = setUp();
    const media = new FakeMedia(1);
    lowering.lower();
    fire('play', media);
    fire('play', { matches: () => false });
    expect(media.heard).toBe(0.15);
  });

  it("lowers a change made with the browser's own controls", () => {
    const { attach, fire, lowering } = setUp();
    const media = attach(1);
    lowering.lower();
    fire('volumechange', media);
    expect(media.volume).toBe(1);
    media.heard = 0.6;
    fire('volumechange', media);
    expect(media.heard).toBeCloseTo(0.09);
    lowering.restore();
    expect(media.heard).toBe(0.6);
  });

  it('restores by itself when the lease is not renewed', () => {
    const { attach, lowering } = setUp();
    const media = attach(1);
    lowering.lower();
    vi.advanceTimersByTime(4000);
    lowering.lower();
    vi.advanceTimersByTime(4000);
    expect(media.heard).toBe(0.15);
    vi.advanceTimersByTime(1000);
    expect(media.heard).toBe(1);
  });

  it('leaves the page alone when no speech plays', () => {
    const { FakeMedia, attach, lowering } = setUp();
    const media = attach(1);
    lowering.restore();
    media.volume = 0.3;
    void new FakeMedia().play();
    expect([media.volume, media.heard]).toEqual([0.3, 0.3]);
  });

  it("keeps the browser's error for a wrong volume", () => {
    const { attach, lowering } = setUp();
    const media = attach(1);
    lowering.lower();
    expect(() => (media.volume = 2)).toThrow(RangeError);
    expect(media.heard).toBe(0.15);
  });
});
