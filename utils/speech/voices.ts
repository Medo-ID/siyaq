export interface VoiceLike {
  name: string;
  lang: string;
  localService: boolean;
}

export type VoiceChoice<V> = { kind: 'voice'; voice: V } | { kind: 'no-voice' } | { kind: 'online-only' };

export const isEnglish = (voice: VoiceLike) => /^en([-_]|$)/i.test(voice.lang);
const isUsEnglish = (voice: VoiceLike) => /^en[-_]us([-_]|$)/i.test(voice.lang);

/** The user's choice if it can be used, then on-device US English, other on-device English, and online voices if allowed. */
export function pickVoice<V extends VoiceLike>(voices: readonly V[], allowOnline: boolean, preferred = ''): VoiceChoice<V> {
  const english = voices.filter(isEnglish);
  const local = english.filter((voice) => voice.localService);
  const online = english.filter((voice) => !voice.localService);
  const chosen = english.find(({ name, localService }) => preferred !== '' && name === preferred && (localService || allowOnline));
  const voice = chosen ?? local.find(isUsEnglish) ?? local[0] ?? (allowOnline ? (online.find(isUsEnglish) ?? online[0]) : undefined);
  if (voice) return { kind: 'voice', voice };
  return online.length > 0 ? { kind: 'online-only' } : { kind: 'no-voice' };
}

const VOICES_TIMEOUT_MS = 2000;

/** Browsers may load voices after the page, and announce them with `voiceschanged`. */
export function loadVoices(synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const voices = synth.getVoices();
  if (voices.length > 0) return Promise.resolve(voices);
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      synth.removeEventListener('voiceschanged', finish);
      resolve(synth.getVoices());
    };
    const timer = setTimeout(finish, VOICES_TIMEOUT_MS);
    synth.addEventListener('voiceschanged', finish);
  });
}
