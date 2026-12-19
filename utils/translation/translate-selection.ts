import { isOnlyParticles } from './arabic';
import { RecentCache } from './cache';
import type { WordInSentence } from './marking';
import type { TranslationProvider } from './provider';

export type TranslationRequest = ({ kind: 'word' } & WordInSentence) | { kind: 'phrase'; text: string };

export type TranslationResult =
  | { kind: 'word'; contextual: string | null; literal: string; sentence: string }
  | { kind: 'phrase'; translation: string }
  | { kind: 'error'; reason: 'too-long' | 'failed' };

export function parseTranslationRequest(value: unknown): TranslationRequest | null {
  if (typeof value !== 'object' || value === null) return null;
  const { kind, text, before, word, after } = value as Record<string, unknown>;
  if (kind === 'phrase' && isFilled(text)) return { kind, text };
  if (kind === 'word' && typeof before === 'string' && isFilled(word) && typeof after === 'string') {
    return { kind, before, word, after };
  }
  return null;
}

function isFilled(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

export function createSelectionTranslator(provider: TranslationProvider) {
  const cache = new RecentCache<TranslationResult>(100);

  return async (request: TranslationRequest): Promise<TranslationResult> => {
    const key = JSON.stringify([provider.id, request]);
    const cached = cache.get(key);
    if (cached) return cached;

    const text = request.kind === 'word' ? request.before + request.word + request.after : request.text;
    if (provider.exceedsLimit(text)) return { kind: 'error', reason: 'too-long' };
    try {
      if (!(await provider.isAvailable())) return { kind: 'error', reason: 'failed' };
      const result = request.kind === 'word' ? await translateWord(provider, request) : await translatePhrase(provider, request.text);
      cache.set(key, result);
      return result;
    } catch {
      return { kind: 'error', reason: 'failed' };
    }
  };
}

async function translatePhrase(provider: TranslationProvider, text: string): Promise<TranslationResult> {
  return { kind: 'phrase', translation: await provider.translate(text, 'en', 'ar') };
}

async function translateWord(provider: TranslationProvider, request: WordInSentence): Promise<TranslationResult> {
  const { before, word, after } = request;
  const [literal, inContext] = await Promise.all([
    provider.translate(word, 'en', 'ar'),
    provider.translateInContext?.({ before, word, after }, 'en', 'ar') ??
      provider.translate(before + word + after, 'en', 'ar').then((sentence) => ({ sentence, marked: null })),
  ]);
  const { sentence, marked } = inContext;
  // The engine sometimes marks only the "on" of "on the boats".
  const missedTheWord = marked !== null && isOnlyParticles(marked) && !isOnlyParticles(literal);
  return { kind: 'word', contextual: missedTheWord ? null : marked, literal, sentence };
}
