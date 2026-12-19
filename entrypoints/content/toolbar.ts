const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  translate: ['M3 5h10', 'M8 3v2', 'M11 5c-1 4-4 7-8 9', 'M5 8c1 3 4 5 7 6', 'M12 21l4.5-10L21 21', 'M13.5 18h6'],
  pronounce: ['M4 9v6h4l5 4V5L8 9z', 'M16 9a4 4 0 0 1 0 6', 'M18.5 6.5a8 8 0 0 1 0 11'],
};

function createIcon(paths: string[]): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'size-5 fill-none stroke-current stroke-2');
  for (const d of paths) {
    const path = document.createElementNS(SVG_NAMESPACE, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

function createButton(label: string, paths: string[]): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.className =
    'flex size-8 cursor-pointer items-center justify-center rounded-lg text-ink hover:text-accent focus-visible:outline-2 focus-visible:outline-accent';
  button.append(createIcon(paths));
  return button;
}

export function createToolbar(): HTMLElement {
  const toolbar = document.createElement('div');
  toolbar.role = 'toolbar';
  toolbar.ariaLabel = 'Selected text';
  toolbar.className = 'acrylic fixed z-[2147483647] flex gap-1 rounded-lg p-1';
  toolbar.append(createButton('Translate', ICON_PATHS.translate), createButton('Pronounce', ICON_PATHS.pronounce));
  // Pressing a button must not clear the page's selection.
  toolbar.addEventListener('mousedown', (event) => event.preventDefault());
  return toolbar;
}
