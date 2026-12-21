export const SLOW_RATE = 0.6;

export interface SpeechSettings {
  rate: number;
  allowOnlineVoices: boolean;
}

export const DEFAULT_SPEECH_SETTINGS: SpeechSettings = { rate: 1, allowOnlineVoices: false };

export type SpeechError = 'no-voice' | 'online-only' | 'failed';
export type SpeechOutcome = { kind: 'ended' } | { kind: 'stopped' } | { kind: 'error'; reason: SpeechError };

export interface SpeakOptions {
  rate: number;
  allowOnlineVoices: boolean;
  /** Called once audio actually starts. */
  onStart: () => void;
}

export interface SpeechProvider {
  readonly id: string;
  /** Cancels any current speech first. */
  speak(text: string, options: SpeakOptions): Promise<SpeechOutcome>;
  stop(): void;
}
