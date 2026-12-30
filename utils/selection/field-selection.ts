import type { Point } from './position';
import type { ReadableSelection } from './readable-selection';

export type TextField = HTMLInputElement | HTMLTextAreaElement;
type FieldTraits = Record<'type' | 'autocomplete' | 'name' | 'id', string>;

const READABLE_TYPES = ['text', 'search', 'textarea'];
const PRIVATE_AUTOCOMPLETE = /password|one-time-code|\bcc-/i;
// Also catches a password that the page shows as plain text.
const PRIVATE_NAME = /passw|passcode|secret|\botp\b|cvv|cvc|card.?num|\bpin\b/i;

/** Passwords, payment cards, and one-time codes are never read. */
export function isReadableField({ type, autocomplete, name, id }: FieldTraits): boolean {
  if (!READABLE_TYPES.includes(type) || PRIVATE_AUTOCOMPLETE.test(autocomplete)) return false;
  return !PRIVATE_NAME.test(name) && !PRIVATE_NAME.test(id);
}

export function getFieldSelection(field: TextField, pointer?: Point): ReadableSelection | null {
  const { type, name, id } = field;
  // Firefox's `autocomplete` property leaves out values it does not support, such as card fields.
  if (!isReadableField({ type, name, id, autocomplete: field.getAttribute('autocomplete') ?? '' })) return null;
  const { value, selectionStart, selectionEnd } = field;
  if (selectionStart === null || selectionEnd === null) return null;
  const selected = value.slice(selectionStart, selectionEnd);
  if (!selected.trim()) return null;

  return {
    text: selected.trim(),
    getEnd: createEndFinder(field, pointer),
    readSurroundings: () => ({
      before: value.slice(0, selectionStart),
      word: selected,
      after: value.slice(selectionEnd),
    }),
  };
}

/** Browsers don't say where text sits inside a field, so this uses the pointer, or else the field itself. */
function createEndFinder(field: TextField, pointer?: Point): () => DOMRect {
  const start = field.getBoundingClientRect();
  if (!pointer) return () => field.getBoundingClientRect();
  const x = Math.max(0, Math.min(pointer.x - start.left, start.width));
  const y = Math.max(0, Math.min(pointer.y - start.top, start.height));
  return () => {
    const { left, top } = field.getBoundingClientRect();
    return new DOMRect(left + x, top + y - 10, 0, 20);
  };
}
