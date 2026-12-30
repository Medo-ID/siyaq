import { describe, expect, it } from 'vitest';
import { hasEnglishLetters, isSingleWord } from '@/utils/selection/readable-selection';

describe('hasEnglishLetters', () => {
  it.each(['word', 'A', '3 cats', 'مرحبا hello'])('accepts %s', (text) => {
    expect(hasEnglishLetters(text)).toBe(true);
  });

  it.each(['', '123', '...', 'مرحبا', '漢字'])('rejects "%s"', (text) => {
    expect(hasEnglishLetters(text)).toBe(false);
  });
});

describe('isSingleWord', () => {
  it.each(['word', ' word ', '“word,”', "don't", 'don’t', 'well-known', 'café'])('accepts %s', (text) => {
    expect(isSingleWord(text)).toBe(true);
  });

  it.each(['two words', 'one, two', 'a/b', 'abc123', '', '...'])('rejects "%s"', (text) => {
    expect(isSingleWord(text)).toBe(false);
  });
});
