import type { Gesture } from '../gestures/classifier';
import type { Intent } from '../safety/machine';

// POINT, PINCH and TWO_FINGERS also need movement, so pipeline.ts handles them
export const FIXED_INTENTS: Partial<Record<Gesture, Intent>> = {
  OPEN_PALM: 'PALM',
  FIST: 'RESET_VIEW',
  THUMBS_UP: 'CONFIRM',
  THUMBS_DOWN: 'CANCEL',
};