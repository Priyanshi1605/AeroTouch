import type { Gesture } from '../gestures/classifier';
import type { Swipe } from '../gestures/swipe';

export class DebugPanel {
  private el = document.createElement('pre');
  private lastSwipe = '-';

  constructor() {
    this.el.style.cssText =
      'position:fixed;top:8px;right:8px;z-index:10;margin:0;padding:10px;' +
      'background:#000c;color:#0f0;font:16px monospace;';
    document.body.appendChild(this.el);
    window.addEventListener('keydown', (e) => {
      if (e.key.toLowerCase() === 'd') this.el.hidden = !this.el.hidden;
    });
  }

  update(gesture: Gesture, confidence: number, pinchRatio: number, swipe: Swipe | null): void {
    if (swipe) this.lastSwipe = swipe; // keep it readable after the swipe ends
    this.el.textContent = [
      `gesture:    ${gesture}`,
      `confidence: ${confidence.toFixed(2)}`,
      `pinch:      ${pinchRatio.toFixed(2)}`,
      `last swipe: ${this.lastSwipe}`,
    ].join('\n');
  }
}