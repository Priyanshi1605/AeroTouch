import { GESTURE_CONFIG as cfg } from '../config';

export type Gesture =
  | 'OPEN_PALM' | 'POINT' | 'PINCH' | 'TWO_FINGERS'
  | 'FIST' | 'THUMBS_UP' | 'THUMBS_DOWN' | 'NONE';

export interface Features {
  fingers: { thumb: boolean; index: boolean; middle: boolean; ring: boolean; pinky: boolean };
  pinchRatio: number; // thumb tip to index tip / palm size
  indexReach: number; // wrist to index tip / palm size
  thumbDirY: number;  // (thumb tip y - landmark 2 y) / palm size; negative = up
  handScore: number;  // MediaPipe hand confidence, 0 to 1
}

export interface Classification {
  gesture: Gesture;
  confidence: number;
}

function match(f: Features): Gesture {
  const { thumb, index, middle, ring, pinky } = f.fingers;

  // Pinch goes first. The reach check stops a fist (thumb resting on
  // the index finger) from being read as a pinch.
  if (f.pinchRatio < cfg.pinchThreshold && f.indexReach > cfg.pinchMinReach) return 'PINCH';

  if (thumb && index && middle && ring && pinky) return 'OPEN_PALM';
  if (index && middle && !ring && !pinky) return 'TWO_FINGERS';
  if (index && !middle && !ring && !pinky) return 'POINT';

  if (!index && !middle && !ring && !pinky) {
    if (!thumb) return 'FIST';
    if (f.thumbDirY < -cfg.thumbVertical) return 'THUMBS_UP';
    if (f.thumbDirY > cfg.thumbVertical) return 'THUMBS_DOWN';
  }
  // Anything unclear does nothing: the safe default.
  return 'NONE';
}

export function classify(f: Features): Classification {
  if (f.handScore < cfg.minHandConfidence) return { gesture: 'NONE', confidence: f.handScore };
  return { gesture: match(f), confidence: f.handScore };
}