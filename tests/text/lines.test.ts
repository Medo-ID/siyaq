import { describe, expect, it } from 'vitest';
import { joinLines } from '@/utils/text/lines';

describe('joinLines', () => {
  it.each([
    ['lines of a sentence', 'on the bank\nof the river.\n', 'on the bank of the river.'],
    ['a word split across lines', 'a trans-\nlation tool', 'a translation tool'],
    ['a real hyphen inside a line', 'a well-known\ntool', 'a well-known tool'],
    ['separate paragraphs', 'One\nline.\n\nTwo\nlines.', 'One line.\n\nTwo lines.'],
    ['blank text', ' \n \n ', ''],
  ])('handles %s', (_name, text, expected) => {
    expect(joinLines(text)).toBe(expected);
  });
});
