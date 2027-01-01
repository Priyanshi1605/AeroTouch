import type { Decision } from '../safety/machine';
import type { Viewer } from '../viewer/viewer';
import type { Move } from './pipeline';

export function route(viewer: Viewer, decision: Decision, move: Move): void {
  if (decision.type !== 'execute') return;

  switch (decision.intent) {
    case 'SCROLL_NEXT': viewer.scroll(move.steps); break;
    case 'SCROLL_PREV': viewer.scroll(-move.steps); break;
    case 'ZOOM_IN': viewer.zoom(1.2); break;
    case 'ZOOM_OUT': viewer.zoom(1 / 1.2); break;
    case 'PAN': viewer.pan(move.dx, move.dy); break;
    case 'RESET_VIEW': viewer.reset(); break;
  }
}