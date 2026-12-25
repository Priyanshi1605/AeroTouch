import { describe, expect, it } from 'vitest';
import type { Gesture } from '../gestures/classifier';
import { GestureSmoother } from '../gestures/smoother';

function feed(smoother: GestureSmoother, frames: Gesture[]) {
  return frames.map((g) => smoother.update(g));
}

describe('GestureSmoother', () => {
  it('waits for 3 matching frames', () => {
    const s = new GestureSmoother();
    expect(feed(s, ['POINT', 'POINT', 'POINT'])).toEqual(['NONE', 'NONE', 'POINT']);
  });
  it('ignores a one-frame glitch', () => {
    const s = new GestureSmoother();
    feed(s, ['POINT', 'POINT', 'POINT']);
    expect(feed(s, ['FIST', 'POINT'])).toEqual(['POINT', 'POINT']);
  });
  it('clears on reset', () => {
    const s = new GestureSmoother();
    feed(s, ['FIST', 'FIST', 'FIST']);
    s.reset();
    expect(s.update('FIST')).toBe('NONE');
  });
});