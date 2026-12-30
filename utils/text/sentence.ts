import type { WordInSentence } from '@/utils/translation/marking';

const ABBREVIATION_AT_END = /(?:^|[\s(])(?:Mr|Mrs|Ms|Dr|Prof|St|Jr|Sr|vs|No|Fig|e\.g|i\.e|[A-Z](?:\.[A-Z])*)\.\s*$/;
const MAX_CONTEXT_CHARACTERS = 2000;

/** Narrows the text around a word to its own sentence. */
export function findSentence({ before, word, after }: WordInSentence): WordInSentence {
  const leading = word.match(/^[\p{P}\s]*/u)![0];
  const trailing = word.slice(leading.length).match(/[\p{P}\s]*$/u)![0];
  const core = word.slice(leading.length, word.length - trailing.length);

  const textBefore = before.slice(-MAX_CONTEXT_CHARACTERS) + leading;
  const textAfter = trailing + after.slice(0, MAX_CONTEXT_CHARACTERS);
  const { start, end } = findSentenceBounds(textBefore + core + textAfter, textBefore.length);

  return {
    before: textBefore.slice(start).trimStart(),
    word: core,
    after: textAfter.slice(0, Math.max(0, end - textBefore.length - core.length)).trimEnd(),
  };
}

interface Bounds {
  start: number;
  end: number;
}

function findSentenceBounds(text: string, position: number): Bounds {
  const sentences = splitSentences(text);
  return sentences.find(({ end }) => end > position) ?? sentences.at(-1) ?? { start: 0, end: 0 };
}

/** The sentences with something to say. */
export function getSpokenSentences(text: string): Bounds[] {
  return splitSentences(text).filter(({ start, end }) => /[\p{L}\p{N}]/u.test(text.slice(start, end)));
}

/** Covers the whole text, without breaking after abbreviations such as "Dr.". */
function splitSentences(text: string): Bounds[] {
  const sentences: Bounds[] = [];
  for (const { segment, index } of new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)) {
    const last = sentences.at(-1);
    const end = index + segment.length;
    if (last && ABBREVIATION_AT_END.test(text.slice(last.start, last.end))) last.end = end;
    else sentences.push({ start: index, end });
  }
  return sentences;
}

/** Reads the visible text of the block around the selection, split at the selection. */
export function readSurroundingText(range: Range): WordInSentence {
  const parts: WordInSentence = { before: '', word: '', after: '' };
  const walker = document.createTreeWalker(
    getBlock(range.commonAncestorContainer),
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    (node) => (node instanceof Element && isHidden(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  );
  const addWhole = (node: Node, text: string) => {
    const side = range.comparePoint(node, 0);
    parts[side < 0 ? 'before' : side > 0 ? 'after' : 'word'] += text;
  };

  let previousBlock: Element | undefined;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node instanceof HTMLBRElement) addWhole(node, getPdfText(node) ? ' ' : '\n');
    if (!(node instanceof Text)) continue;

    const block = getBlock(node);
    if (previousBlock && block !== previousBlock) addWhole(node, '\n');
    previousBlock = block;

    const start = node === range.startContainer ? range.startOffset : 0;
    const end = node === range.endContainer ? range.endOffset : node.length;
    if (start === 0 && end === node.length) {
      addWhole(node, readText(node, 0, end));
    } else {
      parts.before += readText(node, 0, start);
      parts.word += readText(node, start, end);
      parts.after += readText(node, end, node.length);
    }
  }
  return parts;
}

/** The text of a PDF page drawn by pdf.js, which positions every line separately. */
export function getPdfText(node: Node): Element | null {
  return (node instanceof Element ? node : node.parentElement)?.closest('.textLayer') ?? null;
}

function getBlock(node: Node): Element {
  const pdfText = getPdfText(node);
  if (pdfText) return pdfText;
  let element = node instanceof Element ? node : node.parentElement!;
  while (element.parentElement && /^(?:inline|contents)/.test(getComputedStyle(element).display)) {
    element = element.parentElement;
  }
  return element;
}

function isHidden(element: Element): boolean {
  return !element.checkVisibility() && getComputedStyle(element).display !== 'contents';
}

/** Collapses whitespace like the browser does. In preformatted text, a blank line ends a paragraph. */
function readText(node: Text, start: number, end: number): string {
  const text = node.data.slice(start, end);
  const isPreformatted = getComputedStyle(node.parentElement!).whiteSpace.startsWith('pre');
  const paragraphs = isPreformatted ? text.split(/\n\s*\n/) : [text];
  return paragraphs.map((paragraph) => paragraph.replace(/\s+/g, ' ')).join('\n');
}
