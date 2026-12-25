import { describe, expect, it } from 'vitest';
import { SwipeDetector } from '../gestures/swipe';

// Moves the wrist in equal steps and collects any swipes.
function run(stepX: number, stepY: number, stepMs: number, isOpen = true) {
  const detector = new SwipeDetector();
  const found: string[] = [];
  for (let i = 0; i < 5; i++) {
    const swipe = detector.update(0.7 + i * stepX, 0.5 + i * stepY, i * stepMs, isOpen);
    if (swipe) found.push(swipe);
  }
  return found;
}

describe('SwipeDetector', () => {
  it('detects a fast swipe once', () => {
    expect(run(-0.1, 0, 50)).toEqual(['SWIPE_RIGHT']);
  });
  it('ignores slow movement', () => {
    expect(run(-0.02, 0, 100)).toEqual([]);
  });
  it('ignores diagonal movement', () => {
    expect(run(-0.1, 0.1, 50)).toEqual([]);
  });
  it('ignores a closed hand', () => {
    expect(run(-0.1, 0, 50, false)).toEqual([]);
  });
});