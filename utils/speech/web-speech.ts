import { getSpokenSentences } from '@/utils/text/sentence';
import type { SpeechOutcome, SpeechProvider } from './provider';
import { loadVoices, pickVoice } from './voices';

/** `synth` is undefined in browsers without the Web Speech API. */
export function createWebSpeechProvider(synth: SpeechSynthesis | undefined): SpeechProvider {
  // Bumped by every speak and stop, so a request still waiting for voices knows it was replaced.
  let generation = 0;

  return {
    id: 'web-speech',
    async speak(text, { rate, allowOnlineVoices, voiceName, onStart, onProgress }) {
      const thisRequest = ++generation;
      if (!synth) return { kind: 'error', reason: 'no-voice' };
      synth.cancel();
      const voices = await loadVoices(synth);
      if (thisRequest !== generation) return { kind: 'stopped' };
      const choice = pickVoice(voices, allowOnlineVoices, voiceName);
      if (choice.kind !== 'voice') return { kind: 'error', reason: choice.kind };

      const { voice } = choice;
      const speakSentence = (sentence: string, start: number) =>
        new Promise<SpeechOutcome>((resolve) => {
          const utterance = new SpeechSynthesisUtterance(sentence);
          utterance.voice = voice;
          utterance.lang = voice.lang;
          utterance.rate = rate;
          utterance.onstart = onStart;
          // Not every voice reports words. Then the sentence's start is the best known place.
          utterance.onboundary = ({ name, charIndex }) => {
            if (name !== 'sentence') onProgress({ sentence: start, word: start + charIndex });
          };
          utterance.onend = () => resolve({ kind: 'ended' });
          utterance.onerror = ({ error }) =>
            resolve(
              error === 'canceled' || error === 'interrupted'
                ? { kind: 'stopped' }
                : { kind: 'error', reason: error === 'not-allowed' ? 'blocked' : 'failed' },
            );
          synth.speak(utterance);
        });

      // One sentence at a time, so our place in a long text is always known.
      for (const { start, end } of getSpokenSentences(text)) {
        const sentence = text.slice(start, end);
        onProgress({ sentence: start, word: start });
        const outcome = await speakSentence(sentence, start);
        if (thisRequest !== generation) return { kind: 'stopped' };
        if (outcome.kind !== 'ended') return outcome;
      }
      return { kind: 'ended' };
    },
    stop() {
      generation++;
      synth?.cancel();
    },
  };
}
