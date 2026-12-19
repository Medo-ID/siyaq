import { createIconButton, el } from './dom';

export function createToolbar(onTranslate: (event: MouseEvent) => void): HTMLElement {
  const translate = createIconButton('Translate', 'translate');
  translate.addEventListener('click', onTranslate);

  const toolbar = el(
    'div',
    'acrylic fixed z-[2147483647] flex gap-1 rounded-lg p-1',
    translate,
    createIconButton('Pronounce', 'pronounce'),
  );
  toolbar.role = 'toolbar';
  toolbar.ariaLabel = 'Selected text';
  return toolbar;
}
