import { describe, expect, it } from 'vitest';
import { extractFeatures, handSpeed } from '../gestures/features';
import type { Landmark } from '../types';

const ASPECT = 16 / 9;
type XY = [number, number];

// A made-up right hand in "square" units: wrist at (0, 0), fingers point up (-y).
const FINGER_X = [-0.04, 0, 0.04, 0.08];

function hand(open: boolean): XY[] {
  const thumb: XY[] = open
    ? [[-0.05, -0.03], [-0.09, -0.06], [-0.12, -0.09], [-0.15, -0.12]]
    : [[-0.05, -0.03], [-0.07, -0.07], [-0.05, -0.10], [-0.01, -0.11]];
  const fingers = FINGER_X.flatMap((x): XY[] =>
    open
      ? [[x, -0.12], [x, -0.17], [x, -0.21], [x, -0.25]]
      : [[x, -0.12], [x, -0.16], [x, -0.12], [x, -0.09]],
  );
  return [[0, 0], ...thumb, ...fingers];
}

// Place the hand in the frame, optionally rotated, resized or mirrored.
function place(points: XY[], { angle = 0, scale = 1, mirror = false } = {}): Landmark[] {
  const a = (angle * Math.PI) / 180;
  return points.map(([px, py]) => {
    const x = (mirror ? -px : px) * scale;
    const y = py * scale;
    return {
      x: 0.5 + (x * Math.cos(a) - y * Math.sin(a)) / ASPECT,
      y: 0.6 + x * Math.sin(a) + y * Math.cos(a),
      z: 0,
    };
  });
}

const read = (l: Landmark[]) => extractFeatures(l, ASPECT);
const flags = (l: Landmark[]) => Object.values(read(l).extended);

describe('extractFeatures', () => {
  it('sees all fingers extended on an open palm', () => {
    expect(flags(place(hand(true)))).toEqual([true, true, true, true, true]);
  });

  it('sees all fingers curled on a fist', () => {
    expect(flags(place(hand(false)))).toEqual([false, false, false, false, false]);
  });

  it('gives the same answer for a mirrored, rotated or upside-down hand', () => {
    for (const change of [{ mirror: true }, { angle: 30 }, { angle: 180 }]) {
      expect(flags(place(hand(true), change))).toEqual([true, true, true, true, true]);
      expect(flags(place(hand(false), change))).toEqual([false, false, false, false, false]);
    }
  });

  it('keeps the pinch ratio when the hand is farther from the camera', () => {
    const near = read(place(hand(true))).pinchRatio;
    const far = read(place(hand(true), { scale: 0.5 })).pinchRatio;
    expect(far).toBeCloseTo(near, 6);
  });

  it('rejects an incomplete hand', () => {
    expect(() => extractFeatures([], ASPECT)).toThrow();
  });
});

describe('handSpeed', () => {
  it('measures movement in palm sizes per second', () => {
    const start = place(hand(true));
    const moved = start.map((p) => ({ ...p, y: p.y - 0.12 })); // one palm size
    expect(handSpeed(start, moved, 500, ASPECT)).toBeCloseTo(2, 6);
  });

  it('returns 0 when no time has passed', () => {
    const start = place(hand(true));
    expect(handSpeed(start, start, 0, ASPECT)).toBe(0);
  });
});