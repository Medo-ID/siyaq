import { describe, expect, it } from 'vitest';
import { isMostlyEnglish } from '@/utils/text/article';

describe('isMostlyEnglish', () => {
  it.each(['A plain sentence.', 'The word سياق means context, or so they say.', 'Café 2026'])('accepts %s', (text) => {
    expect(isMostlyEnglish(text)).toBe(true);
  });

  it.each(['جلس الصياد على ضفة النهر', 'كلمة word في جملة عربية طويلة', '123', ''])('rejects "%s"', (text) => {
    expect(isMostlyEnglish(text)).toBe(false);
  });
});
