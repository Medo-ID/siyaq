import { markWord, readMarkedTranslation } from './marking';
import type { TranslationProvider } from './provider';

/** About two seconds of work for the local model. */
export const LOCAL_MAX_CHARACTERS = 5000;

type RunLocalModel = (text: string, html: boolean) => Promise<string>;

export function createLocalProvider(runLocalModel: RunLocalModel): TranslationProvider {
  return {
    id: 'local',
    isAvailable: async () => typeof WebAssembly === 'object',
    exceedsLimit: (text) => text.length > LOCAL_MAX_CHARACTERS,
    translate: (text) => runLocalModel(text, false),
    translateInContext: async (word) => readMarkedTranslation(await runLocalModel(markWord(word), true)),
  };
}
