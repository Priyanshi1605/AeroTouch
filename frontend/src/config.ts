export const CONFIG = {
  // A finger counts as extended when its tip is this many times farther
  // from the reference point than its middle joint. Starting guess: tune it.
  fingerExtendedRatio: 1.1,
};

export const GESTURE_CONFIG = {
  pinchThreshold: 0.25,
  pinchMinReach: 1.2,
  thumbVertical: 0.5,
  minHandConfidence: 0.6,
};

export const SWIPE_CONFIG = {
  maxSamples: 10,    // wrist positions remembered
  maxMs: 500,        // older positions are dropped
  minSamples: 4,     // ignores a single jumpy frame
  minDistance: 0.25, // fraction of the frame width
  flatness: 2,       // sideways must be 2x the up/down movement
};

export const SMOOTHING_CONFIG = {
  stableFrames: 3, // higher = steadier but slower to react
};