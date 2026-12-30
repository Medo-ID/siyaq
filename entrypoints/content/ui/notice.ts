import { el } from './dom';

/** A short message at the bottom of the page, for shortcuts that have nothing else to show. */
export function createNotice(text: string): HTMLElement {
  const notice = el(
    'p',
    'acrylic appear fixed inset-x-0 bottom-20 z-[2147483647] mx-auto w-fit max-w-[min(26rem,calc(100vw-16px))] rounded-xl px-4 py-2.5 font-sans text-sm text-ink',
    text,
  );
  notice.role = 'status';
  return notice;
}
