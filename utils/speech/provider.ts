export const SLOW_RATE = 0.6;

export interface SpeechSettings {
  rate: number;
  allowOnlineVoices: boolean;
  /** The chosen voice's name, or empty for the best match. */
  voiceName: string;
}

export const DEFAULT_SPEECH_SETTINGS: SpeechSettings = { rate: 1, allowOnlineVoices: false, voiceName: '' };

/** `blocked` means the browser wants a click on the page before it plays any sound. */
export type SpeechError = 'no-voice' | 'online-only' | 'blocked' | 'failed';
export type SpeechOutcome = { kind: 'ended' } | { kind: 'stopped' } | { kind: 'error'; reason: SpeechError };

/** Offsets in the spoken text: the current sentence's start, and the current word's when the voice reports it. */
export interface SpeechProgress {
  sentence: number;
  word: number;
}

export interface SpeakOptions extends SpeechSettings {
  /** Called once audio actually starts. */
  onStart: () => void;
  onProgress: (progress: SpeechProgress) => void;
}

export interface SpeechProvider {
  readonly id: string;
  /** Cancels any current speech first. */
  speak(text: string, options: SpeakOptions): Promise<SpeechOutcome>;
  stop(): void;
}
