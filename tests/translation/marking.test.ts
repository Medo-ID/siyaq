import { describe, expect, it } from 'vitest';
import { markWord, readMarkedTranslation } from '@/utils/translation/marking';

describe('markWord', () => {
  it('escapes page text so only our mark is a tag', () => {
    expect(markWord({ before: 'a < b & ', word: '<b>x</b>', after: ' > c' })).toBe(
      'a &lt; b &amp; <b>&lt;b&gt;x&lt;/b&gt;</b> &gt; c',
    );
  });
});

describe('readMarkedTranslation', () => {
  it('reads the sentence and the marked word', () => {
    expect(readMarkedTranslation('جلسوا <b>على ضفة</b> النهر.')).toEqual({
      sentence: 'جلسوا على ضفة النهر.',
      marked: 'على ضفة',
    });
  });

  it('joins neighboring marks and drops outer punctuation', () => {
    expect(readMarkedTranslation('<b>طار</b> <b>ليلا.</b>').marked).toBe('طار ليلا');
  });

  it.each([
    ['missing', 'جملة'],
    ['empty', 'في <b></b> ربيع'],
    ['only punctuation', 'في <b>.</b>'],
    ['split', '<b>ستقوم</b> الشركة <b>بمعالجة</b>'],
  ])('reports no meaning when the mark is %s', (_name, html) => {
    expect(readMarkedTranslation(html).marked).toBeNull();
  });

  it('decodes each entity once', () => {
    expect(readMarkedTranslation('&amp;lt; &lt;b&gt; <b>س</b>').sentence).toBe('&lt; <b> س');
  });
});
