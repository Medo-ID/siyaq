export interface Size {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

type Box = Pick<DOMRect, 'top' | 'bottom' | 'right'>;

const GAP = 8;

/** Places a box below the end of the selection, or above it when there is no room. */
export function placeNearSelection(end: Box, size: Size, viewport: Size): { left: number; top: number } {
  const below = end.bottom + GAP;
  const fitsBelow = below + size.height + GAP <= viewport.height;
  return {
    left: clamp(end.right, viewport.width - size.width - GAP),
    top: clamp(fitsBelow ? below : end.top - GAP - size.height, viewport.height - size.height - GAP),
  };
}

function clamp(value: number, max: number): number {
  return Math.max(GAP, Math.min(value, max));
}

export function getSelectionEnd(range: Range): DOMRect {
  const rects = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
  return rects.at(-1) ?? range.getBoundingClientRect();
}
