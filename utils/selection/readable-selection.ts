import { getFieldSelection, type TextField } from './field-selection';
import { joinLines } from '@/utils/text/lines';
import { getSelectionEnd, type Point } from './position';
import { getPdfText, readSurroundingText } from '@/utils/text/sentence';
import type { WordInSentence } from '@/utils/translation/marking';

const SINGLE_WORD = /^\p{Script=Latin}+(?:['’-]\p{Script=Latin}+)*$/u;
const EDGE_PUNCTUATION = /^[\p{P}\s]+|[\p{P}\s]+$/gu;

export function hasEnglishLetters(text: string): boolean {
  return /[a-z]/i.test(text);
}

export function isSingleWord(text: string): boolean {
  return SINGLE_WORD.test(text.replace(EDGE_PUNCTUATION, ''));
}

export interface ReadableSelection {
  text: string;
  /** Where the selection ends on screen now. */
  getEnd(): DOMRect;
  /** The text around the selection, when there is any to give a word its context. */
  readSurroundings?(): WordInSentence;
  /** Text read from a picture can't be selected again, so the card lets the user click its words. */
  isFromImage?: boolean;
}

/** Returns the selected page text, or null when there is nothing we should act on. */
export function getReadableSelection(doc: Document, pointer?: Point): ReadableSelection | null {
  const focused = getFocusedElement(doc);
  if (focused?.matches('input, textarea')) {
    const field = getFieldSelection(focused as TextField, pointer);
    return field && hasEnglishLetters(field.text) ? field : null;
  }

  const selection = doc.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0).cloneRange();
  const isInPdf = getPdfText(range.commonAncestorContainer) !== null;
  const text = isInPdf ? joinLines(selection.toString()) : selection.toString().trim();
  if (!hasEnglishLetters(text)) return null;
  return { text, getEnd: () => getSelectionEnd(range), readSurroundings: () => readSurroundingText(range) };
}

function getFocusedElement(doc: Document): Element | null {
  let element = doc.activeElement;
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
  return element;
}
