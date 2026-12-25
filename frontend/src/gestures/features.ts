import { CONFIG } from '../config';
import type { Landmark } from '../types';

// MediaPipe landmark numbers
const WRIST = 0;
const THUMB_IP = 3;
const THUMB_TIP = 4;
const INDEX_TIP = 8;
const MIDDLE_MCP = 9;
const PINKY_MCP = 17;
// [tip, middle joint] for each of the four fingers
const FINGERS = {
  index: [8, 6],
  middle: [12, 10],
  ring: [16, 14],
  pinky: [20, 18],
} as const;

export interface HandFeatures {
  extended: { thumb: boolean; index: boolean; middle: boolean; ring: boolean; pinky: boolean };
  palmSize: number;
  pinchRatio: number;
}

// x is a fraction of the width and y of the height, so on a 16:9 frame they are
// different units. Multiplying x (and z, which shares x's scale) by
// width / height makes distances comparable in every direction.
function square(p: Landmark, aspect: number): Landmark {
  return { x: p.x * aspect, y: p.y, z: p.z * aspect };
}

function distance(a: Landmark, b: Landmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export function extractFeatures(landmarks: Landmark[], aspect: number): HandFeatures {
  if (landmarks.length !== 21) {
    throw new Error(`Expected 21 landmarks, got ${landmarks.length}`);
  }
  const p = landmarks.map((l) => square(l, aspect));
  const ratio = CONFIG.fingerExtendedRatio;

  // Distance from the wrist, not "is the tip higher than the joint", so the
  // result does not change when the hand is rotated or points downward.
  const isExtended = ([tip, joint]: readonly [number, number]) =>
    distance(p[WRIST], p[tip]) > distance(p[WRIST], p[joint]) * ratio;

  const palmSize = distance(p[WRIST], p[MIDDLE_MCP]);

  return {
    extended: {
      // The thumb folds across the palm, so measure from the little finger's base.
      thumb:
        distance(p[PINKY_MCP], p[THUMB_TIP]) > distance(p[PINKY_MCP], p[THUMB_IP]) * ratio,
      index: isExtended(FINGERS.index),
      middle: isExtended(FINGERS.middle),
      ring: isExtended(FINGERS.ring),
      pinky: isExtended(FINGERS.pinky),
    },
    palmSize,
    // Dividing by palm size keeps the value the same near or far from the camera.
    pinchRatio: palmSize > 0 ? distance(p[THUMB_TIP], p[INDEX_TIP]) / palmSize : Infinity,
  };
}

/** Wrist speed in palm sizes per second, so it does not depend on camera distance. */
export function handSpeed(
  previous: Landmark[],
  current: Landmark[],
  elapsedMs: number,
  aspect: number,
): number {
  const { palmSize } = extractFeatures(current, aspect);
  if (elapsedMs <= 0 || palmSize === 0) return 0;
  const moved = distance(square(previous[WRIST], aspect), square(current[WRIST], aspect));
  return moved / palmSize / (elapsedMs / 1000);
}