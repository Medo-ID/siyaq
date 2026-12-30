import { decodeCapturedImage } from '@/utils/ocr/captured-image';
import { sendMessage } from '@/utils/messages';
import { hasEnglishLetters } from '@/utils/selection/readable-selection';
import { el } from './ui/dom';

type OnText = (text: string, box: DOMRect, event: UIEvent) => void;

const HINT = 'Drag over the text. Press Enter to read everything, or Escape to cancel.';
const SMALLEST_BOX = 8;

/** Shows a still picture of the tab, where the user draws a box around the text to read. */
export async function createCaptureOverlay(image: string, onText: OnText): Promise<HTMLElement> {
  const picture = await createImageBitmap(new Blob([decodeCapturedImage(image)], { type: 'image/png' }));
  const canvas = el('canvas', 'size-full');
  canvas.width = picture.width;
  canvas.height = picture.height;
  canvas.getContext('2d')!.drawImage(picture, 0, 0);

  const frame = el('div', 'pointer-events-none absolute rounded-sm outline-2 outline-white shadow-[0_0_0_200vmax_rgb(0_0_0/0.5)]');
  const hint = el('p', 'acrylic pointer-events-none absolute inset-x-0 top-4 mx-auto w-fit max-w-[90vw] rounded-xl px-4 py-2 text-sm text-ink', HINT);
  hint.role = 'status';
  const overlay = el('div', 'fixed inset-0 z-[2147483647] cursor-crosshair touch-none overflow-hidden font-sans outline-none', canvas, frame, hint);
  overlay.tabIndex = -1;
  overlay.role = 'dialog';
  overlay.ariaLabel = 'Capture text';

  let start: { x: number; y: number } | undefined;
  let isReading = false;

  function getBox({ clientX, clientY }: PointerEvent): DOMRect {
    const { x, y } = start!;
    return new DOMRect(Math.min(x, clientX), Math.min(y, clientY), Math.abs(clientX - x), Math.abs(clientY - y));
  }

  function drawBox({ x, y, width, height }: DOMRect) {
    Object.assign(frame.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` });
  }

  async function read(box: DOMRect, event: UIEvent) {
    isReading = true;
    hint.textContent = 'Reading the text…';
    const text = await sendMessage('readImage', crop(canvas, box)).catch(() => null);
    isReading = false;
    if (!overlay.isConnected) return;
    if (text && hasEnglishLetters(text)) return onText(text, box, event);
    hint.textContent = `${text === null ? 'Reading did not work.' : 'No English text found.'} ${HINT}`;
  }

  overlay.addEventListener('pointerdown', (event) => {
    if (isReading || event.button !== 0) return;
    overlay.setPointerCapture(event.pointerId);
    start = { x: event.clientX, y: event.clientY };
    drawBox(getBox(event));
  });
  overlay.addEventListener('pointermove', (event) => {
    if (start) drawBox(getBox(event));
  });
  overlay.addEventListener('pointerup', (event) => {
    if (!start) return;
    const box = getBox(event);
    start = undefined;
    if (box.width >= SMALLEST_BOX && box.height >= SMALLEST_BOX) void read(box, event);
  });
  overlay.addEventListener('pointercancel', () => (start = undefined));
  overlay.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !isReading) void read(overlay.getBoundingClientRect(), event);
  });
  // Scrolling the page would close the picture.
  overlay.addEventListener('wheel', (event) => event.preventDefault(), { passive: false });
  return overlay;
}

function crop(source: HTMLCanvasElement, box: DOMRect): string {
  const { width, height } = source.getBoundingClientRect();
  const scaleX = source.width / width;
  const scaleY = source.height / height;
  const part = document.createElement('canvas');
  part.width = Math.round(box.width * scaleX);
  part.height = Math.round(box.height * scaleY);
  part.getContext('2d')!.drawImage(source, -box.x * scaleX, -box.y * scaleY);
  return part.toDataURL('image/png');
}
