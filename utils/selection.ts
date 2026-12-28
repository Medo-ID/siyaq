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
  range: Range;
}

/** Returns the selected page text, or null when there is nothing we should act on. */
export function getReadableSelection(doc: Document): ReadableSelection | null {
  const selection = doc.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  if ([selection.anchorNode, selection.focusNode, getFocusedElement(doc)].some(isEditable)) return null;

  const text = selection.toString().trim();
  return hasEnglishLetters(text) ? { text, range: selection.getRangeAt(0).cloneRange() } : null;
}

function getFocusedElement(doc: Document): Element | null {
  let element = doc.activeElement;
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
  return element;
}

function isEditable(node: Node | null): boolean {
  const element = node instanceof Element ? node : node?.parentElement;
  if (!element) return false;
  return (
    (element instanceof HTMLElement && element.isContentEditable) ||
    element.closest('input, textarea, select, [role="textbox"]') !== null
  );
}
