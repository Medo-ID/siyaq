/** Creates an element whose content is always plain text or other elements, never HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  translate: ['M3 5h10', 'M8 3v2', 'M11 5c-1 4-4 7-8 9', 'M5 8c1 3 4 5 7 6', 'M12 21l4.5-10L21 21', 'M13.5 18h6'],
  pronounce: ['M4 9v6h4l5 4V5L8 9z', 'M16 9a4 4 0 0 1 0 6', 'M18.5 6.5a8 8 0 0 1 0 11'],
  pause: ['M9 6v12', 'M15 6v12'],
  resume: ['M8 5.5v13L18.5 12z'],
  back: ['M18 6v12l-9-6z', 'M6 6v12'],
  forward: ['M6 6v12l9-6z', 'M18 6v12'],
  slow: ['M4.2 18a9 9 0 1 1 15.6 0', 'M12 13.5L8 9.5'],
  copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
};

function createIcon(paths: string[]): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'size-4.5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]');
  for (const d of paths) {
    const path = document.createElementNS(SVG_NAMESPACE, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/** A labeled set of controls. */
export function createGroup(label: string, className: string, ...children: Node[]): HTMLElement {
  const group = el('div', className, ...children);
  group.role = 'group';
  group.ariaLabel = label;
  return group;
}

export type IconName = keyof typeof ICON_PATHS;

export function createIconButton(label: string, icon: IconName): HTMLButtonElement {
  const button = el(
    'button',
    'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink hover:bg-hover hover:text-accent focus-visible:outline-2 focus-visible:outline-accent',
  );
  button.type = 'button';
  setIconButton(button, label, icon);
  return button;
}

export function setIconButton(button: HTMLButtonElement, label: string, icon: IconName) {
  button.replaceChildren(createIcon(ICON_PATHS[icon]));
  button.title = label;
  button.ariaLabel = label;
}
