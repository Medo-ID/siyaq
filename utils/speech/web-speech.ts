import type { SpeechOutcome, SpeechProvider } from './provider';
import { loadVoices, pickVoice } from './voices';

/** `synth` is undefined in browsers without the Web Speech API. */
export function createWebSpeechProvider(synth: SpeechSynthesis | undefined): SpeechProvider {
  // Bumped by every speak and stop, so a request still waiting for voices knows it was replaced.
  let generation = 0;

  return {
    id: 'web-speech',
    async speak(text, { rate, allowOnlineVoices, onStart }) {
      const thisRequest = ++generation;
      if (!synth) return { kind: 'error', reason: 'no-voice' };
      synth.cancel();
      const voices = await loadVoices(synth);
      if (thisRequest !== generation) return { kind: 'stopped' };
      const choice = pickVoice(voices, allowOnlineVoices);
      if (choice.kind !== 'voice') return { kind: 'error', reason: choice.kind };

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = choice.voice;
      utterance.lang = choice.voice.lang;
      utterance.rate = rate;
      return new Promise<SpeechOutcome>((resolve) => {
        utterance.onstart = onStart;
        utterance.onend = () => resolve({ kind: 'ended' });
        utterance.onerror = ({ error }) =>
          resolve(error === 'canceled' || error === 'interrupted' ? { kind: 'stopped' } : { kind: 'error', reason: 'failed' });
        synth.speak(utterance);
      });
    },
    stop() {
      generation++;
      synth?.cancel();
    },
  };
}
