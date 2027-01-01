export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 8;

export interface ViewState {
  index: number; // current slice, starting at 0
  count: number;
  zoom: number;
  panX: number; // canvas pixels from the centre
  panY: number;
  size: number; // canvas width and height in pixels
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function initialView(count: number, size = 512): ViewState {
  return { index: Math.floor(count / 2), count, zoom: 1, panX: 0, panY: 0, size };
}

// The image may only move as far as it overflows the canvas
function clampPan(v: ViewState): ViewState {
  const limit = Math.max(0, (v.size * v.zoom - v.size) / 2);
  return { ...v, panX: clamp(v.panX, -limit, limit), panY: clamp(v.panY, -limit, limit) };
}

export function scroll(v: ViewState, delta: number): ViewState {
  return { ...v, index: clamp(v.index + delta, 0, v.count - 1) };
}

export function zoom(v: ViewState, factor: number): ViewState {
  return clampPan({ ...v, zoom: clamp(v.zoom * factor, MIN_ZOOM, MAX_ZOOM) });
}

export function pan(v: ViewState, dx: number, dy: number): ViewState {
  return clampPan({ ...v, panX: v.panX + dx, panY: v.panY + dy });
}

export function reset(v: ViewState): ViewState {
  return initialView(v.count, v.size);
}