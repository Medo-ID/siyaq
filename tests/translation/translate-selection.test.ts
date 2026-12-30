import { describe, expect, it, vi } from 'vitest';
import type { TranslationProvider } from '@/utils/translation/provider';
import { createSelectionTranslator, parseTranslationRequest } from '@/utils/translation/translate-selection';

const word = { kind: 'word', before: 'the ', word: 'bank', after: ' of the river' } as const;

function createProvider(overrides: Partial<TranslationProvider> = {}): TranslationProvider {
  return {
    id: 'test',
    isAvailable: async () => true,
    exceedsLimit: (text) => text.length > 50,
    translate: vi.fn(async (text: string) => `ar(${text})`),
    translateInContext: async () => ({ sentence: 'جملة', marked: 'ضفة' }),
    ...overrides,
  };
}

describe('createSelectionTranslator', () => {
  it('returns three results for a word', async () => {
    expect(await createSelectionTranslator(createProvider())(word)).toEqual({
      kind: 'word',
      contextual: 'ضفة',
      literal: 'ar(bank)',
      sentence: 'جملة',
    });
  });

  it('never presents a literal result as contextual', async () => {
    const translate = createSelectionTranslator(createProvider({ translateInContext: undefined }));
    expect(await translate(word)).toEqual({
      kind: 'word',
      contextual: null,
      literal: 'ar(bank)',
      sentence: 'ar(the bank of the river)',
    });
  });

  it.each([
    ['قوارب', null],
    ['على', 'على'],
  ])('accepts a lone particle only when the word is one: %s', async (literal, contextual) => {
    const provider = createProvider({
      translate: async () => literal,
      translateInContext: async () => ({ sentence: 'جملة', marked: 'على' }),
    });
    expect(await createSelectionTranslator(provider)(word)).toMatchObject({ contextual, literal });
  });

  it('caches results by selection', async () => {
    const provider = createProvider();
    const translate = createSelectionTranslator(provider);
    await translate({ kind: 'phrase', text: 'one' });
    await translate({ kind: 'phrase', text: 'one' });
    await translate({ kind: 'phrase', text: 'two' });
    expect(provider.translate).toHaveBeenCalledTimes(2);
  });

  it('reports long selections instead of cutting them', async () => {
    const provider = createProvider();
    const result = await createSelectionTranslator(provider)({ kind: 'phrase', text: 'a'.repeat(51) });
    expect(result).toEqual({ kind: 'error', reason: 'too-long' });
    expect(provider.translate).not.toHaveBeenCalled();
  });

  it('tries again after a failure', async () => {
    const translate = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue('نص');
    const translateSelection = createSelectionTranslator(createProvider({ translate }));
    const request = { kind: 'phrase', text: 'text' } as const;
    expect(await translateSelection(request)).toEqual({ kind: 'error', reason: 'failed' });
    expect(await translateSelection(request)).toEqual({ kind: 'phrase', translation: 'نص' });
  });
});

describe('parseTranslationRequest', () => {
  it('accepts valid requests and drops unknown fields', () => {
    expect(parseTranslationRequest({ ...word, extra: 1 })).toEqual(word);
    expect(parseTranslationRequest({ kind: 'phrase', text: 'hi' })).toEqual({ kind: 'phrase', text: 'hi' });
  });

  it.each([null, 'text', {}, { kind: 'phrase', text: ' ' }, { kind: 'phrase', text: 5 }, { kind: 'word', word: 'x' }])(
    'rejects %j',
    (value) => {
      expect(parseTranslationRequest(value)).toBeNull();
    },
  );
});
