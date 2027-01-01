
export const CONFIG = {
  // A finger counts as extended when its tip is this many times farther
  // from the reference point than its middle joint. Starting guess: tune it.
  fingerExtendedRatio: 1.1,
};

export const GESTURE_CONFIG = {
   pinchThreshold: 0.35,
   pinchMinReach: 1.0,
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


export const SAFETY_CONFIG = {
  engageHoldMs: 1000,
  actionHoldMs: 300,
  cooldownMs: 700,
  handLostMs: 2000,
  confirmWindowMs: 3000,
  idleLockMs: 60000,
  minConfidence: 0.6,
};

export const ZONE_CONFIG = { x: 0.2, y: 0.15, w: 0.6, h: 0.7 };

export const MOTION_CONFIG = {
  stillSpeed: 1.5, // palm sizes per second; faster than this means the palm is moving
  deadZone: 0.06, // how far the hand must move, as a fraction of the frame
  panStep: 40, // pixels the image moves per pan
};

