import { describe, expect, it } from 'vitest';
import { initialView, pan, reset, scroll, zoom } from '../viewer/viewState';

const start = initialView(100);

describe('viewer', () => {
  it('VI-01 scrolling stops at the first and last slice', () => {
    expect(scroll(start, 500).index).toBe(99);
    expect(scroll(start, -500).index).toBe(0);
  });
  it('VI-02 zoom stays between 0.5 and 8', () => {
    expect(zoom(start, 100).zoom).toBe(8);
    expect(zoom(start, 0.01).zoom).toBe(0.5);
  });
  it('VI-03 pan is clamped to the image edges', () => {
    expect(pan(zoom(start, 2), 9999, -9999)).toMatchObject({ panX: 256, panY: -256 });
    expect(pan(start, 50, 50)).toMatchObject({ panX: 0, panY: 0 });
  });
  it('VI-04 reset returns to the defaults', () => {
    expect(reset(pan(zoom(scroll(start, 10), 3), 40, 40))).toEqual(start);
  });
});