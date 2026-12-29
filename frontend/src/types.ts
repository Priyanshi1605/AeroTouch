/** One MediaPipe hand point. x and y are 0 to 1 of the frame width and height. */
export interface Landmark {
  x: number;
  y: number;
  z: number;
}