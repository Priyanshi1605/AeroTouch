import type { Gesture } from '../gestures/classifier';
import type { Intent } from '../safety/machine';
import type { Landmark } from '../types';
import { FIXED_INTENTS } from './intents';

export interface Move {
  intent: Intent | null;
  steps: number;
  dx: number;
  dy: number;
}

const REST = 0.07; // "do nothing" band around the middle, for scrolling
const ZOOM_CHANGE = 0.2; // how much the finger gap must change
const PAN_START = 0.04; // how far the palm must move before the image follows
const PAN_SPEED = 900; // image pixels per full camera width of hand movement

export class IntentResolver {
  private anchor: number | null = null; // finger gap we measure from
  private gap = 0;
  private direction = 0; // 1 = zooming in, -1 = zooming out, 0 = not chosen yet
  private used = false; // one zoom step per finger movement
  private missed = 0;
  private panFrom: { x: number; y: number } | null = null;
  private palm = { x: 0, y: 0 };
  private last: 'zoom' | 'pan' | null = null;

  reset(): void {
    this.anchor = null;
    this.direction = 0;
    this.used = false;
    this.missed = 0;
    this.panFrom = null;
    this.last = null;
  }

  // called after an action runs
  done(): void {
    if (this.last === 'zoom') this.used = true;
    if (this.last === 'pan') this.panFrom = { ...this.palm };
  }

  update(gesture: Gesture, hand: Landmark[], aspect: number, engaged: boolean): Move {
    const move: Move = { intent: null, steps: 1, dx: 0, dy: 0 };
    const dist = (a: number, b: number) =>
      Math.hypot((hand[a].x - hand[b].x) * aspect, hand[a].y - hand[b].y);
    const sideways = Math.abs(hand[8].x - hand[5].x) * aspect > Math.abs(hand[8].y - hand[5].y);
    const zooming =
      sideways &&
      (gesture === 'POINT' || gesture === 'PINCH' || (gesture === 'FIST' && this.anchor !== null));

    if (zooming) {
      this.missed = 0;
      this.panFrom = null;
      this.last = 'zoom';
      this.gap = dist(4, 8) / dist(0, 9);
      if (!engaged || this.anchor === null) {
        this.anchor = this.gap;
        this.direction = 0;
        this.used = false;
        return move;
      }
      if (this.direction === 0) {
        if (Math.abs(this.gap - this.anchor) <= ZOOM_CHANGE) return move;
        this.direction = Math.sign(this.gap - this.anchor);
      }
      const forward = (this.gap - this.anchor) * this.direction;
      if (this.used) {
        // wait for the fingers to come back before the next step
        if (forward < -ZOOM_CHANGE) {
          this.used = false;
          this.anchor = this.gap;
        } else if (forward > 0) {
          this.anchor = this.gap;
        }
      } else if (forward < 0) {
        this.anchor = this.gap; // returning your fingers does not zoom
      } else if (forward > ZOOM_CHANGE) {
        move.intent = this.direction > 0 ? 'ZOOM_IN' : 'ZOOM_OUT';
      }
      return move;
    }
    // ignore a brief flicker while zooming
    if (gesture === 'NONE' && this.anchor !== null && this.missed++ < 8) return move;

    if (gesture === 'OPEN_PALM') {
      this.anchor = null;
      this.palm = { x: hand[9].x, y: hand[9].y };
      this.last = 'pan';
      if (!engaged || this.panFrom === null) this.panFrom = { ...this.palm };
      const dx = this.panFrom.x - this.palm.x; // flipped: the video is mirrored
      const dy = this.palm.y - this.panFrom.y;
      if (Math.hypot(dx, dy) > PAN_START) {
        move.intent = 'PAN';
        move.dx = dx * PAN_SPEED;
        move.dy = dy * PAN_SPEED;
      } else {
        move.intent = 'PALM'; // held still: engage or lock
      }
      return move;
    }
    this.reset();

    const down = hand[9].y - 0.5;
    if (gesture === 'POINT') {
      if (Math.abs(down) > REST) move.intent = down < 0 ? 'SCROLL_NEXT' : 'SCROLL_PREV';
      move.steps = 2;
    } else if (gesture !== 'PINCH' && gesture !== 'TWO_FINGERS') {
      move.intent = FIXED_INTENTS[gesture] ?? null;
    }
    return move;
  }
}