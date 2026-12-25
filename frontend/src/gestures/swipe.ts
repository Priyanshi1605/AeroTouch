import { SWIPE_CONFIG as cfg } from '../config';

export type Swipe = 'SWIPE_LEFT' | 'SWIPE_RIGHT';

interface Sample { x: number; y: number; t: number }

export class SwipeDetector {
  private history: Sample[] = [];

  // Call when the hand disappears, so old positions are not reused.
  reset(): void {
    this.history = [];
  }

  // x, y: raw wrist landmark (0 to 1). t: time in ms.
  update(x: number, y: number, t: number, isOpen: boolean): Swipe | null {
    this.history.push({ x, y, t });
    this.history = this.history
      .filter((s) => t - s.t <= cfg.maxMs)
      .slice(-cfg.maxSamples);

    if (!isOpen || this.history.length < cfg.minSamples) return null;

    const first = this.history[0];
    const dx = x - first.x;
    const dy = y - first.y;

    if (Math.abs(dx) < cfg.minDistance) return null;
    if (Math.abs(dx) < cfg.flatness * Math.abs(dy)) return null;

    this.reset(); // one movement gives one swipe
    // The raw camera image is mirrored: your right is decreasing x.
    return dx < 0 ? 'SWIPE_RIGHT' : 'SWIPE_LEFT';
  }
}