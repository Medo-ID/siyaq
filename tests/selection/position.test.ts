import { describe, expect, it } from 'vitest';
import { placeNearSelection } from '@/utils/selection/position';

const size = { width: 80, height: 40 };
const viewport = { width: 1000, height: 600 };
const place = (right: number, top: number, bottom: number) =>
  placeNearSelection({ right, top, bottom }, size, viewport);

describe('placeNearSelection', () => {
  it('sits below the end of the selection', () => {
    expect(place(300, 100, 120)).toEqual({ left: 300, top: 128 });
  });

  it('moves above when there is no room below', () => {
    expect(place(300, 560, 580)).toEqual({ left: 300, top: 512 });
  });

  it.each([
    ['right edge', 990, 100, 120, { left: 912, top: 128 }],
    ['left edge', -50, 100, 120, { left: 8, top: 128 }],
    ['selection taller than the page', 300, -900, 2000, { left: 300, top: 8 }],
    ['selection starting below the page', 300, 900, 920, { left: 300, top: 552 }],
  ])('stays on screen: %s', (_name, right, top, bottom, expected) => {
    expect(place(right, top, bottom)).toEqual(expected);
  });
});
