import { TEXT_SIZES, type Look } from './settings';

/** Applies the user's theme and text size to one of our elements, and everything in it. */
export function applyLook(element: HTMLElement, { theme, textSize }: Look) {
  element.classList.toggle('theme-light', theme === 'light');
  element.classList.toggle('theme-dark', theme === 'dark');
  element.style.setProperty('--reading-zoom', String(TEXT_SIZES[textSize] ?? 1));
}
