import type { SpeechSession } from '@/utils/speech/session';
import type { TranslationRequest, TranslationResult } from '@/utils/translation/translate-selection';
import { createIconButton, el } from './dom';
import { createSpeechControls } from './speech-controls';

const ERROR_MESSAGES = {
  'too-long': 'This selection is too long to translate on your device. Try a shorter one.',
  failed: 'The translation did not work. Please try again.',
};

export function createCard(request: TranslationRequest, speech: SpeechSession, onClose: () => void) {
  const close = createIconButton('Close', 'close');
  close.addEventListener('click', onClose);
  const english = request.kind === 'word' ? request.word : request.text;
  const { buttons, message } = createSpeechControls(speech, english, { label: 'Listen', withSlow: true });

  const actions = el('div', 'flex shrink-0', ...buttons, close);
  const result = el('div', 'flex flex-col gap-3', el('p', 'text-muted', 'Translating…'));
  result.ariaLive = 'polite';

  const card = el(
    'div',
    'acrylic fixed z-[2147483647] flex max-h-96 w-80 max-w-[calc(100vw-16px)] flex-col gap-3 overflow-y-auto rounded-lg p-4 font-sans text-sm text-ink',
    el('div', 'flex items-start justify-between gap-2', createOriginal(request), actions),
    message,
    result,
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
      close.before(createCopyButton(getMainText(translation)));
    },
  };
}

export type Card = ReturnType<typeof createCard>;

function createOriginal(request: TranslationRequest): HTMLElement {
  const original =
    request.kind === 'phrase'
      ? el('p', 'text-muted whitespace-pre-line', request.text)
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
  return el('section', '', el('h2', 'text-xs text-muted', label), content);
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
    return false;
  }
}
