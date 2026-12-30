import { describe, expect, it } from 'vitest';
import { findSentence } from '@/utils/text/sentence';

/** Reads `text` with the selection in [brackets], and shows the result the same way. */
function find(text: string): string {
  const [before = '', word = '', after = ''] = text.split(/[[\]]/);
  const sentence = findSentence({ before, word, after });
  return `${sentence.before}[${sentence.word}]${sentence.after}`;
}

describe('findSentence', () => {
  it.each([
    ['middle', 'One here. They sat on the [bank] today. Two there.', 'They sat on the [bank] today.'],
    ['first word', 'One here. [They] sat. Two.', '[They] sat.'],
    ['last word', 'One here. They [sat]. Two.', 'They [sat].'],
    ['only text', '[word]', '[word]'],
    ['title before a name', 'Hi. I met Dr. [Smith] today. Bye.', 'I met Dr. [Smith] today.'],
    ['initials', 'Hi. The U.S. [Senate] voted. Bye.', 'The U.S. [Senate] voted.'],
    ['question and quotes', 'Yes. “Is it [far]?” he asked. No.', '“Is it [far]?”'],
    ['line break', 'A Title\nThe [word] here\nNext line', 'The [word] here'],
    ['decimal number', 'It rose 3.5 [percent] today. Ok.', 'It rose 3.5 [percent] today.'],
  ])('finds the sentence: %s', (_name, text, expected) => {
    expect(find(text)).toBe(expected);
  });

  it('moves spaces and punctuation out of the word', () => {
    expect(find('They sat on the[ bank, ]then left.')).toBe('They sat on the [bank], then left.');
  });
});
