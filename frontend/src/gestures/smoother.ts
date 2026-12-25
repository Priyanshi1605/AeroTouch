import { SMOOTHING_CONFIG as cfg } from '../config';
import type { Gesture } from './classifier';

export class GestureSmoother {
  private stable: Gesture = 'NONE';
  private candidate: Gesture = 'NONE';
  private count = 0;

  // Call when the hand disappears.
  reset(): void {
    this.stable = 'NONE';
    this.candidate = 'NONE';
    this.count = 0;
  }

  // Takes this frame's gesture and returns the trusted one.
  update(gesture: Gesture): Gesture {
    if (gesture === this.candidate) {
      this.count++;
    } else {
      this.candidate = gesture;
      this.count = 1;
    }
    if (this.count >= cfg.stableFrames) this.stable = this.candidate;
    return this.stable;
  }
}