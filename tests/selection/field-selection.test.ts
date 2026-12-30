import { describe, expect, it } from 'vitest';
import { getFieldSelection, isReadableField, type TextField } from '@/utils/selection/field-selection';

const traits = { type: 'text', autocomplete: '', name: '', id: '' };

describe('isReadableField', () => {
  it.each([{}, { type: 'search' }, { type: 'textarea' }, { name: 'message' }, { id: 'shipping' }])('reads %o', (field) => {
    expect(isReadableField({ ...traits, ...field })).toBe(true);
  });

  it.each([
    { type: 'password' },
    { type: 'email' },
    { type: 'number' },
    { autocomplete: 'current-password' },
    { autocomplete: 'one-time-code' },
    { autocomplete: 'billing cc-number' },
    { name: 'userPassword' },
    { id: 'card-number' },
    { id: 'cvv' },
  ])('ignores %o', (field) => {
    expect(isReadableField({ ...traits, ...field })).toBe(false);
  });
});

describe('getFieldSelection', () => {
  const field = (start: number | null, end: number | null, extra = {}) =>
    ({
      ...traits,
      value: 'We sat on the bank today.',
      selectionStart: start,
      selectionEnd: end,
      getAttribute: () => null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 20 }),
      ...extra,
    }) as unknown as TextField;

  it('reads the selected word with the text around it', () => {
    const selection = getFieldSelection(field(14, 18));
    expect(selection?.text).toBe('bank');
    expect(selection?.readSurroundings?.()).toEqual({ before: 'We sat on the ', word: 'bank', after: ' today.' });
  });

  it.each([
    ['nothing selected', field(3, 3)],
    ['no selection support', field(null, null)],
    ['a password', field(14, 18, { type: 'password' })],
    ['a card field Firefox does not report', field(14, 18, { getAttribute: () => 'cc-name' })],
  ])('returns null for %s', (_name, input) => {
    expect(getFieldSelection(input)).toBeNull();
  });
});
