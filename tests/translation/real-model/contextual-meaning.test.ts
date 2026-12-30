import { beforeAll, describe, expect, it } from 'vitest';
import type { TranslateText } from '@/utils/translation/engine';
import { markWord, readMarkedTranslation } from '@/utils/translation/marking';
import cases from './contextual-meaning.json';
import { loadRealEngine } from './load-engine';

const DIACRITICS = /[\u064B-\u0652]/g;

describe('contextual meaning with the real model', () => {
  let translate: TranslateText;
  beforeAll(async () => {
    translate = await loadRealEngine();
  });

  for (const { sentence, accepted, knownMiss } of cases) {
    // A known miss that starts passing fails here, so the list stays accurate.
    const test = knownMiss ? it.fails : it;
    test(sentence, () => {
      const [before = '', word = '', after = ''] = sentence.split(/[[\]]/);
      const { marked } = readMarkedTranslation(translate(markWord({ before, word, after }), true));
      const meaning = marked?.replace(DIACRITICS, '') ?? '';
      expect(accepted.some((arabic) => meaning.includes(arabic))).toBe(true);
    });
  }

  it('keeps special characters as text', () => {
    const word = { before: 'Use <i> & "quotes" at the ', word: 'bank', after: '.' };
    const { sentence, marked } = readMarkedTranslation(translate(markWord(word), true));
    expect(marked).toContain('بنك');
    expect(sentence).toContain('<i>');
    expect(sentence).not.toMatch(/<\/?b>|&lt;|&amp;/);
  });
});
