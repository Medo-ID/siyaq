import { SPEAKING_HEARTBEAT_MS } from '../media-lowering';
import { SLOW_RATE, type SpeechError, type SpeechProvider, type SpeechSettings } from './provider';

export type SpeechListener = (state: 'playing' | 'idle', error?: SpeechError) => void;

interface SessionDeps {
  getSettings: () => Promise<SpeechSettings>;
  /** Repeated while audio plays, so other tabs stay lowered. */
  notifySpeaking: () => void;
  notifyEnded: () => void;
}

/** One speech at a time per page. Each button passes a listener to show its own Listen/Stop state. */
export function createSpeechSession(provider: SpeechProvider, deps: SessionDeps) {
  let active: { listener: SpeechListener } | null = null;
  let heartbeat: ReturnType<typeof setInterval> | undefined;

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

  function replaceActive(next: { listener: SpeechListener } | null) {
    const previous = active;
    active = next;
    if (previous && previous.listener !== next?.listener) previous.listener('idle');
  }

  async function play(text: string, slow: boolean, listener: SpeechListener) {
    const playback = { listener };
    replaceActive(playback);
    listener('playing');

    const settings = await deps.getSettings();
    if (active !== playback) return;
    const outcome = await provider.speak(text, {
      rate: slow ? SLOW_RATE : settings.rate,
      allowOnlineVoices: settings.allowOnlineVoices,
      onStart: () => {
        if (active === playback) startHeartbeat();
      },
    });
    // A newer play or a stop already updated the buttons.
    if (active !== playback) return;
    active = null;
    stopHeartbeat();
    listener('idle', outcome.kind === 'error' ? outcome.reason : undefined);
  }

  /** Does nothing unless our speech is playing, so the page's own speech is never cut off. */
  function stop() {
    if (!active) return;
    replaceActive(null);
    stopHeartbeat();
    provider.stop();
  }

  return { play, stop, isPlaying: (listener: SpeechListener) => active?.listener === listener };
}

export type SpeechSession = ReturnType<typeof createSpeechSession>;
