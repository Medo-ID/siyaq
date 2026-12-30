import { Readability } from '@mozilla/readability';

const BLOCKS = 'h1, h2, h3, h4, h5, h6, p, li, dt, dd, blockquote, div, section, article';
/** Parts that make no sense aloud: code, tables, captions, footnote marks, and Wikipedia's edit links and references. */
const SILENT = 'pre, table:has(th), figure, sup, button, nav, aside, math, .mw-editsection, .references, .reflist';
/** Headings of link lists that follow an article. Nothing after them is worth hearing. */
const END_HEADING = /^(?:references|citations|works cited|bibliography|further reading|external links|see also)$/i;
const SHORTEST_ARTICLE = 250;

/** Finds the page's main text the way Firefox's Reader View does. Returns null when there is none, or it isn't English. */
export function readArticle(page: Document): string | null {
  // The library changes the document it reads, so it gets a copy. It also drops the class names used here.
  const copy = page.cloneNode(true) as Document;
  for (const element of copy.querySelectorAll(SILENT)) element.remove();
  const article = new Readability<Node>(copy, { serializer: (node) => node }).parse();
  if (!(article?.content instanceof Element)) return null;
  const paragraphs = readParagraphs(article.content);
  const text = paragraphs.join('\n\n');
  if (text.length < SHORTEST_ARTICLE || !isMostlyEnglish(text)) return null;
  const title = article.title?.trim();
  return title && paragraphs[0] !== title ? `${title}\n\n${text}` : text;
}

function readParagraphs(content: Element): string[] {
  const paragraphs: string[] = [];
  let lastBlock: Element | null | undefined;
  const walker = content.ownerDocument.createTreeWalker(content, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const { data, parentElement } = walker.currentNode as Text;
    if (!data.trim() && !paragraphs.length) continue;
    const block = parentElement?.closest(BLOCKS) ?? null;
    if (block === lastBlock) paragraphs[paragraphs.length - 1] += data;
    else if (data.trim()) {
      paragraphs.push(data);
      lastBlock = block;
    }
  }
  const cleaned = paragraphs.map((paragraph) => paragraph.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const end = cleaned.findIndex((paragraph) => END_HEADING.test(paragraph));
  return end === -1 ? cleaned : cleaned.slice(0, end);
}

/** Our voices read English only, and another alphabet would come out silent or as noise. */
export function isMostlyEnglish(text: string): boolean {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const latin = text.match(/[a-z]/gi)?.length ?? 0;
  return latin > letters / 2;
}

/** Set by our PDF reader page, where the content script runs next to the PDF instead of an article. */
export const pdfPage = globalThis as {
  siyaqReadPdf?: () => Promise<string | null>;
  /** Set by the content script, for the reader's own button. */
  siyaqPlay?: () => Promise<boolean>;
};
