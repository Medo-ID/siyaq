const ENTITIES: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&amp;': '&' };

export interface WordInSentence {
  before: string;
  word: string;
  after: string;
}

export interface MarkedTranslation {
  sentence: string;
  /** The marked word's translation, or null when the engine lost or split the mark. */
  marked: string | null;
}

export function markWord({ before, word, after }: WordInSentence): string {
  return `${escapeHtml(before)}<b>${escapeHtml(word)}</b>${escapeHtml(after)}`;
}

/** Reads the engine's HTML output as plain text. The result is never inserted as HTML. */
export function readMarkedTranslation(html: string): MarkedTranslation {
  const joined = html.replace(/<\/b>(\s*)<b>/g, '$1');
  const marks = [...joined.matchAll(/<b>(.*?)<\/b>/gs)].map((match) => toText(match[1] ?? ''));
  const marked = marks.length === 1 ? trimPunctuation(marks[0]!) : '';
  return { sentence: toText(joined), marked: marked || null };
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function toText(html: string): string {
  return html.replace(/<\/?b>/g, '').replace(/&(?:lt|gt|amp);/g, (entity) => ENTITIES[entity]!);
}

function trimPunctuation(text: string): string {
  return text.replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu, '');
}
