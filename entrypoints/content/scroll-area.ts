import { el } from './dom';

const MIN_THUMB_PX = 24;
const TRACK_MARGIN_PX = 4;

/**
 * Gives a scrolling element our own always-visible scrollbar. Native ones differ between
 * browsers and can hide themselves. Wheel, touch, and keyboard scrolling stay native.
 */
export function createScrollArea(viewport: HTMLElement, className: string): HTMLElement {
  viewport.classList.add('overflow-y-auto', 'overscroll-contain', '[scrollbar-width:none]', '[&::-webkit-scrollbar]:hidden');
  const thumb = el(
    'div',
    'absolute top-0 right-0 w-3.5 touch-none rounded-full border-[5.5px] border-transparent bg-muted bg-clip-padding hover:bg-accent',
  );
  thumb.ariaHidden = 'true';

  function measure() {
    const { clientHeight, scrollHeight, scrollTop } = viewport;
    const track = clientHeight - 2 * TRACK_MARGIN_PX;
    const height = Math.max(MIN_THUMB_PX, (track * clientHeight) / scrollHeight);
    const hiddenHeight = scrollHeight - clientHeight;
    return { height, hiddenHeight, scrollTop, travel: track - height };
  }

  function update() {
    const { height, hiddenHeight, scrollTop, travel } = measure();
    thumb.hidden = hiddenHeight <= 1;
    if (thumb.hidden) return;
    thumb.style.height = `${height}px`;
    thumb.style.transform = `translateY(${TRACK_MARGIN_PX + (scrollTop / hiddenHeight) * travel}px)`;
  }

  thumb.addEventListener('pointerdown', (down) => {
    thumb.setPointerCapture(down.pointerId);
    const { hiddenHeight, scrollTop, travel } = measure();
    const drag = (move: PointerEvent) => {
      viewport.scrollTop = scrollTop + ((move.clientY - down.clientY) / travel) * hiddenHeight;
    };
    thumb.addEventListener('pointermove', drag);
    thumb.addEventListener('lostpointercapture', () => thumb.removeEventListener('pointermove', drag), { once: true });
  });

  viewport.addEventListener('scroll', update, { passive: true });
  const resizes = new ResizeObserver(update);
  for (const element of [viewport, ...viewport.children]) resizes.observe(element);

  return el('div', `relative flex flex-col ${className}`, viewport, thumb);
}
