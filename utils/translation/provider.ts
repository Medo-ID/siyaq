import type { MarkedTranslation, WordInSentence } from './marking';

export type Language = 'en' | 'ar';

export interface TranslationProvider {
  id: string;
  isAvailable(): Promise<boolean>;
  exceedsLimit(text: string): boolean;
  translate(text: string, from: Language, to: Language): Promise<string>;
  /** Only for providers that derive the word's meaning from its sentence. */
  translateInContext?(word: WordInSentence, from: Language, to: Language): Promise<MarkedTranslation>;
}
