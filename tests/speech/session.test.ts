import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SPEAKING_HEARTBEAT_MS } from '@/utils/audio/media-lowering';
import { DEFAULT_SPEECH_SETTINGS, type SpeakOptions, type SpeechOutcome, type SpeechProvider } from '@/utils/speech/provider';
import { createSpeechSession } from '@/utils/speech/session';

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
    void session.play('word', false);
    expect((await started()).options.rate).toBe(1.3);
    void session.play('word', true);
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]!.options.rate).toBe(0.6);
  });

  it('keeps other audio lowered from the start of audio until it ends', async () => {
    const { session, deps, started } = setup();
    const listener = vi.fn();
    session.attach('word', listener);
    const done = session.play('word', false);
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
    expect(listener.mock.calls).toEqual([['playing', undefined], ['idle', undefined]]);
  });

  const TEXT = 'First one. Second one here.';

  it('pauses, restores audio, and resumes from the same word at the same speed', async () => {
    const { session, deps, calls, started } = setup();
    const listener = vi.fn();
    session.attach(TEXT, listener);
    void session.play(TEXT, true);
    const call = await started();
    call.options.onStart();
    call.options.onProgress({ sentence: 11, word: 18 });
    session.pause();
    expect(listener).toHaveBeenLastCalledWith('paused', undefined);
    expect(deps.notifyEnded).toHaveBeenCalledTimes(1);

    void session.resume(TEXT);
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]).toMatchObject({ text: 'one here.', options: { rate: 0.6 } });
    calls[1]!.options.onProgress({ sentence: 0, word: 4 });
    session.pause();
    void session.resume(TEXT);
    await vi.waitFor(() => expect(calls).toHaveLength(3));
    expect(calls[2]!.text).toBe('here.');
  });

  it('keeps the place of a text interrupted by another one', async () => {
    const { session, calls, started } = setup();
    void session.play(TEXT, false);
    (await started()).options.onProgress({ sentence: 11, word: 11 });
    const word = session.play('word', false);
    expect(session.getView(TEXT)).toMatchObject({ state: 'paused', offset: 11 });
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    calls[1]!.finish({ kind: 'ended' });
    await word;
    void session.resume(TEXT);
    await vi.waitFor(() => expect(calls).toHaveLength(3));
    expect(calls[2]!.text).toBe('Second one here.');
  });

  it('turning Slow on repeats the sentence, and turning it off continues from the word', async () => {
    const { session, calls, started } = setup();
    void session.play(TEXT, false);
    (await started()).options.onProgress({ sentence: 11, word: 18 });
    session.setSlow(TEXT, true);
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]).toMatchObject({ text: 'Second one here.', options: { rate: 0.6 } });
    calls[1]!.options.onProgress({ sentence: 0, word: 7 });
    session.setSlow(TEXT, false);
    await vi.waitFor(() => expect(calls).toHaveLength(3));
    expect(calls[2]).toMatchObject({ text: 'one here.', options: { rate: 1.3 } });
  });

  it('changes speed and place while paused without speaking', async () => {
    const { session, calls, started } = setup();
    void session.play(TEXT, false);
    await started();
    session.pause();
    session.setSlow(TEXT, true);
    session.skipSentence(TEXT, 'forward');
    expect(session.getView(TEXT)).toMatchObject({ state: 'paused', offset: 11, slow: true });
    session.skipSentence(TEXT, 'forward');
    expect(session.getView(TEXT).offset).toBe(11);
    session.skipSentence(TEXT, 'back');
    expect(session.getView(TEXT).offset).toBe(0);
    expect(calls).toHaveLength(1);
  });

  it('going back repeats the current sentence when well into it', async () => {
    const { session, started } = setup();
    const text = 'Short one. A second sentence that is much longer.';
    void session.play(text, false);
    (await started()).options.onProgress({ sentence: 11, word: 34 });
    session.skipSentence(text, 'back');
    expect(session.getView(text)).toMatchObject({ state: 'playing', offset: 11 });
    session.skipSentence(text, 'back');
    expect(session.getView(text).offset).toBe(0);
  });

  it('starts over after a stop, after being forgotten, or after reaching the end', async () => {
    const { session, calls, started } = setup();
    void session.play(TEXT, false);
    (await started()).options.onProgress({ sentence: 11, word: 18 });
    session.stop();
    expect(session.getState(TEXT)).toBe('idle');

    const done = session.resume(TEXT);
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]!.text).toBe(TEXT);
    calls[1]!.options.onProgress({ sentence: 11, word: 18 });
    calls[1]!.finish({ kind: 'ended' });
    await done;
    expect(session.getState(TEXT)).toBe('idle');

    void session.play(TEXT, false);
    session.pause();
    expect(session.getState(TEXT)).toBe('paused');
    session.forget(TEXT);
    expect(session.getState(TEXT)).toBe('idle');
  });

  it('keeps a new button and the player up to date', async () => {
    const { session, started } = setup();
    const [first, second, player] = [vi.fn(), vi.fn(), vi.fn()];
    session.subscribe(player);
    session.attach(TEXT, first);
    const done = session.play(TEXT, false);
    const call = await started();
    expect(session.getView(TEXT).hasStarted).toBe(false);
    call.options.onStart();
    expect(session.getView(TEXT).hasStarted).toBe(true);
    expect(session.attach(TEXT, second)).toBe('playing');
    call.finish({ kind: 'ended' });
    await done;
    expect(second).toHaveBeenLastCalledWith('idle', undefined);
    expect(first).toHaveBeenCalledTimes(1);
    expect(player).toHaveBeenLastCalledWith(TEXT);
  });

  it('toggles: stop returns the button to idle and restores audio', async () => {
    const { session, deps, provider, started } = setup();
    const listener = vi.fn();
    session.attach('word', listener);
    const done = session.play('word', false);
    (await started()).options.onStart();
    expect(session.getState('word')).toBe('playing');

    session.stop();
    await done;
    expect(provider.stop).toHaveBeenCalled();
    expect(session.getState('word')).toBe('idle');
    expect(deps.notifyEnded).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls).toEqual([['playing', undefined], ['idle', undefined]]);
  });

  it('a new play takes over without flicker in the old button or the audio', async () => {
    const { session, deps, calls, started } = setup();
    const first = vi.fn();
    const second = vi.fn();
    session.attach('one', first);
    void session.play('one', false);
    (await started()).options.onStart();

    session.attach('two', second);
    void session.play('two', false);
    calls[0]!.finish({ kind: 'stopped' });
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    expect(deps.notifyEnded).not.toHaveBeenCalled();
    expect(second.mock.calls).toEqual([['playing', undefined]]);
    expect(first.mock.calls).toEqual([['playing', undefined]]);
  });

  it('passes errors to the button and never lowers audio for them', async () => {
    const { session, deps, started } = setup();
    const listener = vi.fn();
    session.attach('word', listener);
    const done = session.play('word', false);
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
