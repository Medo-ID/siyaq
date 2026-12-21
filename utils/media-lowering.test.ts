import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMediaLowering, parseLeaseMs } from './media-lowering';

class FakeMedia {
  constructor(public volume = 1) {}
  matches = (selector: string) => selector === 'audio, video';
}

function createFakeDocument(media: FakeMedia[]) {
  const listeners = new Set<(event: Event) => void>();
  const doc = {
    querySelectorAll: () => media,
    addEventListener: (_type: string, listener: (event: Event) => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: (event: Event) => void) => listeners.delete(listener),
  };
  const play = (target: unknown) => listeners.forEach((listener) => listener({ target } as unknown as Event));
  return { doc: doc as unknown as Document, play, listeners };
}

describe('createMediaLowering', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('lowers to a quarter and restores the original volume', () => {
    const media = [new FakeMedia(1), new FakeMedia(0.4)];
    const lowering = createMediaLowering(createFakeDocument(media).doc);
    lowering.lower(5000);
    expect(media.map((m) => m.volume)).toEqual([0.25, 0.1]);
    lowering.lower(5000);
    expect(media.map((m) => m.volume)).toEqual([0.25, 0.1]);
    lowering.restore();
    expect(media.map((m) => m.volume)).toEqual([1, 0.4]);
  });

  it('keeps a volume someone changed while lowered', () => {
    const media = new FakeMedia(1);
    const lowering = createMediaLowering(createFakeDocument([media]).doc);
    lowering.lower(5000);
    media.volume = 0.7;
    lowering.restore();
    expect(media.volume).toBe(0.7);
  });

  it('lowers media that starts playing during speech, and stops watching after', () => {
    const late = new FakeMedia(0.8);
    const { doc, play, listeners } = createFakeDocument([]);
    const lowering = createMediaLowering(doc);
    lowering.lower(5000);
    play(late);
    play({ matches: () => false });
    expect(late.volume).toBeCloseTo(0.2);
    lowering.restore();
    expect(late.volume).toBe(0.8);
    expect(listeners.size).toBe(0);
  });

  it('restores by itself when the lease is not renewed', () => {
    const media = new FakeMedia(1);
    const lowering = createMediaLowering(createFakeDocument([media]).doc);
    lowering.lower(5000);
    vi.advanceTimersByTime(4000);
    lowering.lower(5000);
    vi.advanceTimersByTime(4000);
    expect(media.volume).toBe(0.25);
    vi.advanceTimersByTime(1000);
    expect(media.volume).toBe(1);
  });

  it('does nothing harmful when restoring twice or without lowering', () => {
    const media = new FakeMedia(0.5);
    const lowering = createMediaLowering(createFakeDocument([media]).doc);
    lowering.restore();
    lowering.lower(5000);
    lowering.restore();
    lowering.restore();
    expect(media.volume).toBe(0.5);
  });
});

describe('parseLeaseMs', () => {
  it.each([1, 5000, 60_000])('accepts %s', (value) => expect(parseLeaseMs(value)).toBe(value));
  it.each([0, -1, 60_001, Infinity, NaN, '5000', null, undefined, {}])('rejects %s', (value) =>
    expect(parseLeaseMs(value)).toBeNull(),
  );
});
