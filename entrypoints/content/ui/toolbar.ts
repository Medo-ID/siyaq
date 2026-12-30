import type { SpeechSession } from '@/utils/speech/session';
import { createIconButton, el } from './dom';
import { createSpeechControls } from './speech-controls';

export function createToolbar(text: string, speech: SpeechSession, onTranslate: (event: MouseEvent) => void): HTMLElement {
  const translate = createIconButton('Translate', 'translate');
  translate.addEventListener('click', onTranslate);
  const { buttons, message } = createSpeechControls(speech, text, { label: 'Pronounce', withSlow: false });

  const toolbar = el(
    'div',
    'acrylic appear fixed z-[2147483647] flex max-w-64 flex-wrap gap-0.5 rounded-xl p-1 font-sans text-ink',
    translate,
    ...buttons,
    message,
  );
  toolbar.role = 'toolbar';
  toolbar.ariaLabel = 'Selected text';
  return toolbar;
}
