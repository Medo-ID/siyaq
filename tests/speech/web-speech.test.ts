import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SPEECH_SETTINGS } from '@/utils/speech/provider';
import { createWebSpeechProvider } from '@/utils/speech/web-speech';

class FakeUtterance {
  voice: unknown;
  lang = '';
  rate = 1;
  onstart?: () => void;
  onboundary?: (event: { name: string; charIndex: number }) => void;
  onend?: () => void;
  onerror?: (event: { error: string }) => void;
  constructor(public text: string) {}
}

function createFakeSynth(voices: { lang: string; localService: boolean }[]) {
  const spoken: FakeUtterance[] = [];
  const synth = {
    getVoices: () => voices,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    cancel: vi.fn(() => spoken.forEach((u) => u.onerror?.({ error: 'interrupted' }))),
    speak: vi.fn((u: FakeUtterance) => spoken.push(u)),
  };
  return { synth: synth as unknown as SpeechSynthesis, spoken };
}

const options = (overrides = {}) => ({ ...DEFAULT_SPEECH_SETTINGS, onStart: vi.fn(), onProgress: vi.fn(), ...overrides });

describe('createWebSpeechProvider', () => {
  beforeEach(() => {
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('speaks with the chosen voice and rate', async () => {
    const us = { lang: 'en-US', localService: true };
    const { synth, spoken } = createFakeSynth([{ lang: 'en-GB', localService: true }, us]);
    const onStart = vi.fn();
    const result = createWebSpeechProvider(synth).speak('hello', options({ rate: 1.5, onStart }));
    await vi.waitFor(() => expect(spoken).toHaveLength(1));
    const [utterance] = spoken;
    expect(utterance).toMatchObject({ text: 'hello', voice: us, lang: 'en-US', rate: 1.5 });
    utterance!.onstart?.();
    expect(onStart).toHaveBeenCalled();
    utterance!.onend?.();
    expect(await result).toEqual({ kind: 'ended' });
  });

  it('speaks one sentence at a time and reports its place', async () => {
    const { synth, spoken } = createFakeSynth([{ lang: 'en-US', localService: true }]);
    const onProgress = vi.fn();
    const result = createWebSpeechProvider(synth).speak('Dr. Lee left. * He ran.', options({ onProgress }));
    await vi.waitFor(() => expect(spoken).toHaveLength(1));
    expect(spoken[0]!.text).toBe('Dr. Lee left. ');
    expect(onProgress).toHaveBeenLastCalledWith({ sentence: 0, word: 0 });
    spoken[0]!.onboundary?.({ name: 'word', charIndex: 4 });
    expect(onProgress).toHaveBeenLastCalledWith({ sentence: 0, word: 4 });
    spoken[0]!.onend?.();
    await vi.waitFor(() => expect(spoken).toHaveLength(2));
    expect(onProgress).toHaveBeenLastCalledWith({ sentence: 14, word: 14 });
    spoken[1]!.onend?.();
    expect(await result).toEqual({ kind: 'ended' });
  });

  it('does not start the next sentence after a stop', async () => {
    const { synth, spoken } = createFakeSynth([{ lang: 'en-US', localService: true }]);
    const provider = createWebSpeechProvider(synth);
    const result = provider.speak('One. Two.', options());
    await vi.waitFor(() => expect(spoken).toHaveLength(1));
    spoken[0]!.onend?.();
    provider.stop();
    expect(await result).toEqual({ kind: 'stopped' });
    expect(spoken).toHaveLength(1);
  });

  it('reports stopped speech and real failures differently', async () => {
    const { synth, spoken } = createFakeSynth([{ lang: 'en-US', localService: true }]);
    const provider = createWebSpeechProvider(synth);
    const stopped = provider.speak('a', options());
    await vi.waitFor(() => expect(spoken).toHaveLength(1));
    provider.stop();
    expect(await stopped).toEqual({ kind: 'stopped' });

    const failed = provider.speak('b', options());
    await vi.waitFor(() => expect(spoken).toHaveLength(2));
    spoken[1]!.onerror?.({ error: 'synthesis-failed' });
    expect(await failed).toEqual({ kind: 'error', reason: 'failed' });
  });

  it('does not speak a request that was stopped while voices loaded', async () => {
    const { synth } = createFakeSynth([]);
    const provider = createWebSpeechProvider(synth);
    vi.useFakeTimers();
    const result = provider.speak('a', options());
    provider.stop();
    await vi.runAllTimersAsync();
    vi.useRealTimers();
    expect(await result).toEqual({ kind: 'stopped' });
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it('explains when only online voices exist or speech is unsupported', async () => {
    const { synth } = createFakeSynth([{ lang: 'en-US', localService: false }]);
    expect(await createWebSpeechProvider(synth).speak('a', options())).toEqual({ kind: 'error', reason: 'online-only' });
    expect(await createWebSpeechProvider(undefined).speak('a', options())).toEqual({ kind: 'error', reason: 'no-voice' });
  });
});
