import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SPEAKING_HEARTBEAT_MS } from '../media-lowering';
import { DEFAULT_SPEECH_SETTINGS, type SpeakOptions, type SpeechOutcome, type SpeechProvider } from './provider';
import { createSpeechSession } from './session';

function createFakeProvider() {
  const calls: { text: string; options: SpeakOptions; finish: (outcome: SpeechOutcome) => void }[] = [];
  const provider: SpeechProvider = {
    id: 'fake',
    speak: (text, options) => new Promise((finish) => calls.push({ text, options, finish })),
    stop: vi.fn(() => calls.forEach((call) => call.finish({ kind: 'stopped' }))),
  };
  return { provider, calls };
}

function setup(rate = 1.3) {
  const { provider, calls } = createFakeProvider();
  const deps = {
    getSettings: vi.fn(async () => ({ ...DEFAULT_SPEECH_SETTINGS, rate })),
    notifySpeaking: vi.fn(),
    notifyEnded: vi.fn(),
  };
  const session = createSpeechSession(provider, deps);
  const started = async () => {
    await vi.waitFor(() => expect(calls.length).toBeGreaterThan(0));
    return calls.at(-1)!;
  };
  return { session, calls, deps, provider, started };
}

describe('createSpeechSession', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('plays at the normal rate, or 0.6x when slow', async () => {
    const { session, calls, started } = setup();
    void session.play('word', false, vi.fn());
    expect((await started()).options.rate).toBe(1.3);
    void session.play('word', true, vi.fn());
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]!.options.rate).toBe(0.6);
  });

  it('keeps other audio lowered from the start of audio until it ends', async () => {
    const { session, deps, started } = setup();
    const listener = vi.fn();
    const done = session.play('word', false, listener);
    const call = await started();
    expect(deps.notifySpeaking).not.toHaveBeenCalled();

    call.options.onStart();
    expect(deps.notifySpeaking).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(SPEAKING_HEARTBEAT_MS * 2);
    expect(deps.notifySpeaking).toHaveBeenCalledTimes(3);

    call.finish({ kind: 'ended' });
    await done;
    expect(deps.notifyEnded).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(SPEAKING_HEARTBEAT_MS * 2);
    expect(deps.notifySpeaking).toHaveBeenCalledTimes(3);
    expect(listener.mock.calls).toEqual([['playing'], ['idle', undefined]]);
  });

  it('toggles: stop returns the button to idle and restores audio', async () => {
    const { session, deps, provider, started } = setup();
    const listener = vi.fn();
    const done = session.play('word', false, listener);
    (await started()).options.onStart();
    expect(session.isPlaying(listener)).toBe(true);

    session.stop();
    await done;
    expect(provider.stop).toHaveBeenCalled();
    expect(session.isPlaying(listener)).toBe(false);
    expect(deps.notifyEnded).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls).toEqual([['playing'], ['idle']]);
  });

  it('a new play takes over without flicker in the old button or the audio', async () => {
    const { session, deps, calls, started } = setup();
    const first = vi.fn();
    const second = vi.fn();
    void session.play('one', false, first);
    (await started()).options.onStart();

    void session.play('two', false, second);
    expect(first).toHaveBeenLastCalledWith('idle');
    calls[0]!.finish({ kind: 'stopped' });
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    expect(deps.notifyEnded).not.toHaveBeenCalled();
    expect(second.mock.calls).toEqual([['playing']]);
  });

  it('passes errors to the button and never lowers audio for them', async () => {
    const { session, deps, started } = setup();
    const listener = vi.fn();
    const done = session.play('word', false, listener);
    (await started()).finish({ kind: 'error', reason: 'online-only' });
    await done;
    expect(listener).toHaveBeenLastCalledWith('idle', 'online-only');
    expect(deps.notifySpeaking).not.toHaveBeenCalled();
    expect(deps.notifyEnded).not.toHaveBeenCalled();
  });

  it('leaves other speech alone when nothing of ours is playing', () => {
    const { session, provider, deps } = setup();
    session.stop();
    expect(provider.stop).not.toHaveBeenCalled();
    expect(deps.notifyEnded).not.toHaveBeenCalled();
  });
});
