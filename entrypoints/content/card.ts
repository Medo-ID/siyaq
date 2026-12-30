import type { SpeechSession } from '@/utils/speech/session';
import type { WordInSentence } from '@/utils/translation/marking';
import type { TranslationRequest, TranslationResult } from '@/utils/translation/translate-selection';
import { createIconButton, el } from './dom';
import { createScrollArea } from './scroll-area';
import { createSpeechControls } from './speech-controls';

const ERROR_MESSAGES = {
  'too-long': 'This selection is too long to translate on your device. Try a shorter one.',
  failed: 'The translation did not work. Please try again.',
};

export type OnWord = (word: WordInSentence, event: MouseEvent) => void;

export function createCard(request: TranslationRequest, speech: SpeechSession, onClose: () => void, onWord?: OnWord) {
  const close = createIconButton('Close', 'close');
  close.addEventListener('click', onClose);
  const english = request.kind === 'word' ? request.word : request.text;
  const { buttons, message } = createSpeechControls(speech, english, { label: 'Listen', withSlow: true });

  const copySlot = el('div', 'flex flex-1 items-center');
  const actions = el('div', 'flex shrink-0 gap-0.5 p-1.5', ...buttons, copySlot, close);
  const result = el('div', 'reading-size flex flex-col gap-3', createLoading());
  result.ariaLive = 'polite';

  // A long selection scrolls on its own, so the Arabic below it is visible right away.
  const isPhrase = request.kind === 'phrase';
  const original = createOriginal(request, onWord);
  const card = el(
    'div',
    'acrylic appear fixed z-[2147483647] flex max-h-[min(24rem,calc(100vh-16px))] w-80 max-w-[calc(100vw-16px)] flex-col rounded-xl font-sans text-sm text-ink',
    actions,
    ...(isPhrase ? [createScrollArea(original, 'mb-3 shrink-0')] : []),
    createScrollArea(el('div', 'flex min-h-0 flex-col gap-3 px-4 pb-4', message, ...(isPhrase ? [] : [original]), result), 'min-h-0'),
  );
  card.role = 'dialog';
  card.ariaLabel = 'Translation';

  return {
    element: card,
    focus: () => close.focus(),
    show(translation: TranslationResult) {
      if (translation.kind === 'error') {
        result.replaceChildren(el('p', '', ERROR_MESSAGES[translation.reason]));
        return;
      }
      result.replaceChildren(...createResult(translation));
      copySlot.replaceChildren(createCopyButton(getMainText(translation)));
    },
  };
}

export type Card = ReturnType<typeof createCard>;

function createLoading(): HTMLElement {
  const bar = 'h-4 rounded bg-hover motion-safe:animate-pulse';
  return el(
    'div',
    'flex flex-col items-end gap-2',
    el('span', 'sr-only', 'Translating…'),
    el('div', `${bar} w-2/5`),
    el('div', `${bar} w-4/5`),
  );
}

/** Splits text into words that can be clicked, and everything between them. */
function createWordButtons(text: string, onWord: OnWord): (Node | string)[] {
  let position = 0;
  return text.split(/(\p{Script=Latin}+(?:['’-]\p{Script=Latin}+)*)/u).map((part, index) => {
    const start = position;
    position += part.length;
    const isWord = index % 2 === 1;
    if (!isWord) return part;
    const button = el(
      'button',
      'cursor-pointer rounded-sm hover:bg-hover hover:text-accent focus-visible:outline-2 focus-visible:outline-accent',
      part,
    );
    button.type = 'button';
    const word = { before: text.slice(0, start), word: part, after: text.slice(start + part.length) };
    button.addEventListener('click', (event) => onWord(word, event));
    return button;
  });
}

function createOriginal(request: TranslationRequest, onWord?: OnWord): HTMLElement {
  const original =
    request.kind === 'phrase'
      ? el('p', 'max-h-20 px-4 text-muted whitespace-pre-line', ...(onWord ? createWordButtons(request.text, onWord) : [request.text]))
      : el('p', 'text-muted', request.before, el('strong', 'text-ink', request.word), request.after);
  original.lang = 'en';
  original.dir = 'ltr';
  return original;
}

type Translated = Exclude<TranslationResult, { kind: 'error' }>;

function createResult(translation: Translated): HTMLElement[] {
  if (translation.kind === 'phrase') return [createArabic(translation.translation, 'text-lg whitespace-pre-line')];
  const { contextual, literal, sentence } = translation;
  return [
    createSection(
      'In this sentence',
      contextual
        ? createArabic(contextual, 'text-2xl font-semibold text-accent')
        : el('p', '', 'No separate meaning found. See the full sentence below.'),
    ),
    createSection('Literal meaning', createArabic(literal, 'text-lg')),
    createSection('Full sentence', createArabic(sentence, 'text-base')),
  ];
}

function createSection(label: string, content: HTMLElement): HTMLElement {
  return el('section', '', el('h2', 'mb-0.5 text-xs text-muted', label), content);
}

function createArabic(text: string, className: string): HTMLElement {
  const paragraph = el('p', `font-arabic ${className}`, text);
  paragraph.lang = 'ar';
  paragraph.dir = 'rtl';
  return paragraph;
}

function getMainText(translation: Translated): string {
  return translation.kind === 'phrase' ? translation.translation : (translation.contextual ?? translation.literal);
}

function createCopyButton(text: string): HTMLButtonElement {
  const button = createIconButton('Copy translation', 'copy');
  const status = el('span', 'px-1 text-xs');
  status.role = 'status';
  button.addEventListener('click', async () => {
    const copied = await copyText(text);
    status.textContent = copied ? 'Copied' : 'Copy failed';
    button.after(status);
  });
  return button;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyByCommand(text);
  }
}

/** Chrome blocks the clipboard API in frames from another site, but not the older copy command. */
function copyByCommand(text: string): boolean {
  const onCopy = (event: ClipboardEvent) => {
    event.clipboardData?.setData('text/plain', text);
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  document.addEventListener('copy', onCopy, { capture: true });
  const copied = document.execCommand('copy');
  document.removeEventListener('copy', onCopy, { capture: true });
  return copied;
}
