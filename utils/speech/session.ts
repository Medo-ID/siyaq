import { SPEAKING_HEARTBEAT_MS } from '@/utils/audio/media-lowering';
import { getSpokenSentences } from '@/utils/text/sentence';
import { SLOW_RATE, type SpeechError, type SpeechProgress, type SpeechProvider, type SpeechSettings } from './provider';

/** Past this many characters, going back repeats the current sentence instead of the one before. */
const REPEAT_AFTER_CHARACTERS = 20;

export type SpeechState = 'playing' | 'paused' | 'idle';
export type SpeechListener = (state: SpeechState, error?: SpeechError) => void;

interface SessionDeps {
  getSettings: () => Promise<SpeechSettings>;
  /** Repeated while audio plays, so other tabs stay lowered. */
  notifySpeaking: () => void;
  notifyEnded: () => void;
}

interface Playback {
  text: string;
  slow: boolean;
  hasStarted: boolean;
  /** Where it is now, as offsets in `text`. */
  progress: SpeechProgress;
}

export interface SpeechView {
  state: SpeechState;
  offset: number;
  slow: boolean;
  /** True once audio is heard. */
  hasStarted: boolean;
}

/**
 * One speech at a time per page. Text that was paused or interrupted keeps its place,
 * in this page's memory only.
 */
export function createSpeechSession(provider: SpeechProvider, deps: SessionDeps) {
  let active: Playback | null = null;
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let button: { text: string; listener: SpeechListener } | undefined;
  let subscriber: (text: string) => void = () => {};
  const places = new Map<string, { offset: number; slow: boolean }>();

  function startHeartbeat() {
    if (heartbeat !== undefined) return;
    deps.notifySpeaking();
    heartbeat = setInterval(deps.notifySpeaking, SPEAKING_HEARTBEAT_MS);
  }

  function stopHeartbeat() {
    if (heartbeat === undefined) return;
    clearInterval(heartbeat);
    heartbeat = undefined;
    deps.notifyEnded();
  }

  function keepPlace({ text, slow, progress }: Playback) {
    places.set(text, { offset: progress.word, slow });
  }

  function getView(text: string): SpeechView {
    if (active?.text === text) {
      return { state: 'playing', offset: active.progress.word, slow: active.slow, hasStarted: active.hasStarted };
    }
    const place = places.get(text);
    return { state: place ? 'paused' : 'idle', offset: place?.offset ?? 0, slow: place?.slow ?? false, hasStarted: false };
  }

  const getState = (text: string) => getView(text).state;

  function announce(text: string, error?: SpeechError) {
    if (button?.text === text) button.listener(getState(text), error);
    subscriber(text);
  }

  async function playFrom(text: string, slow: boolean, start: number) {
    const previous = active;
    places.delete(text);
    const playback: Playback = { text, slow, hasStarted: false, progress: { sentence: start, word: start } };
    active = playback;
    if (previous && previous.text !== text) {
      keepPlace(previous);
      announce(previous.text);
    }
    announce(text);

    const settings = await deps.getSettings();
    if (active !== playback) return;
    const outcome = await provider.speak(text.slice(start), {
      ...settings,
      rate: slow ? SLOW_RATE : settings.rate,
      onStart: () => {
        if (active !== playback) return;
        startHeartbeat();
        playback.hasStarted = true;
        subscriber(text);
      },
      onProgress: ({ sentence, word }) => {
        if (active !== playback) return;
        playback.progress = { sentence: start + sentence, word: start + word };
        subscriber(text);
      },
    });
    // A newer play, a pause, or a stop already took over.
    if (active !== playback) return;
    active = null;
    stopHeartbeat();
    if (outcome.kind === 'stopped' || (outcome.kind === 'error' && playback.progress.word > 0)) keepPlace(playback);
    announce(text, outcome.kind === 'error' ? outcome.reason : undefined);
  }

  /** Continues from the kept place. Turning Slow on while playing repeats the current sentence. */
  function play(text: string, slow: boolean) {
    const progress = active?.text === text ? active.progress : undefined;
    const start = progress ? (slow ? progress.sentence : progress.word) : getView(text).offset;
    return playFrom(text, slow, start);
  }

  /** Does nothing unless our speech is playing, so the page's own speech is never cut off. */
  function end(shouldKeepPlace: boolean) {
    if (!active) return;
    const playback = active;
    active = null;
    if (shouldKeepPlace) keepPlace(playback);
    announce(playback.text);
    stopHeartbeat();
    provider.stop();
  }

  return {
    play,
    /** Continues at the speed it was paused at. */
    resume: (text: string) => play(text, getView(text).slow),
    pause: () => end(true),
    /** Stops, and starts from the beginning next time. */
    stop: () => end(false),
    /** Stops this text if it is playing, and drops its place. */
    forget(text: string) {
      if (active?.text === text) return end(false);
      places.delete(text);
      announce(text);
    },
    setSlow(text: string, slow: boolean) {
      if (active?.text === text) return void play(text, slow);
      places.set(text, { offset: getView(text).offset, slow });
      announce(text);
    },
    skipSentence(text: string, direction: 'back' | 'forward') {
      const { offset, slow } = getView(text);
      const sentences = getSpokenSentences(text);
      const current = Math.max(0, sentences.findLastIndex(({ start }) => start <= offset));
      const isWellIn = offset - (sentences[current]?.start ?? 0) > REPEAT_AFTER_CHARACTERS;
      const target = direction === 'forward' ? current + 1 : isWellIn ? current : Math.max(0, current - 1);
      const start = sentences[target]?.start;
      if (start === undefined) return;
      if (active?.text === text) return void playFrom(text, slow, start);
      places.set(text, { offset: start, slow });
      announce(text);
    },
    getState,
    getView,
    isPlaying: () => active !== null,
    /** Connects the button now on screen. It replaces the one before. */
    attach(text: string, listener: SpeechListener): SpeechState {
      button = { text, listener };
      return getState(text);
    },
    /** Called with the text whenever its state, place, or speed changes. */
    subscribe(listener: (text: string) => void) {
      subscriber = listener;
    },
  };
}

export type SpeechSession = ReturnType<typeof createSpeechSession>;
