import { describe, expect, it } from 'vitest';
import { classify, type Features } from '../gestures/classifier';

// shape is thumb, index, middle, ring, pinky: 1 = extended, 0 = curled
function hand(shape: string, extra: Partial<Features> = {}): Features {
  const [thumb, index, middle, ring, pinky] = [...shape].map((c) => c === '1');
  return {
    fingers: { thumb, index, middle, ring, pinky },
    pinchRatio: 0.8, indexReach: 1.6, thumbDirY: 0, handScore: 0.9,
    ...extra,
  };
}

describe('classify', () => {
  it.each([
    ['OPEN_PALM', hand('11111')],
    ['POINT', hand('01000')],
    ['TWO_FINGERS', hand('01100')],
    ['FIST', hand('00000', { indexReach: 0.9 })],
    ['FIST', hand('00000', { indexReach: 0.9, pinchRatio: 0.1 })],
    ['PINCH', hand('10000', { pinchRatio: 0.1, indexReach: 1.5 })],
    ['THUMBS_UP', hand('10000', { thumbDirY: -0.9, indexReach: 0.9 })],
    ['THUMBS_DOWN', hand('10000', { thumbDirY: 0.9, indexReach: 0.9 })],
    ['NONE', hand('10000', { indexReach: 0.9 })],
    ['NONE', hand('11111', { handScore: 0.3 })],
  ])('returns %s', (expected, features) => {
    expect(classify(features).gesture).toBe(expected);
  });
});