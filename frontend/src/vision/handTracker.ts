import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import type { HandLandmarkerResult } from "@mediapipe/tasks-vision";

let handLandmarker: HandLandmarker | null = null;
let lastVideoTime = -1;

export async function initHandTracker(): Promise<void> {
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm"
  );
  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: "/models/hand_landmarker.task",
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numHands: 1,
  });
}

export function detectHands(video: HTMLVideoElement): HandLandmarkerResult | null {
  if (!handLandmarker) return null;
  if (video.readyState < 2) return null;
  if (video.currentTime === lastVideoTime) return null;
  lastVideoTime = video.currentTime;
  return handLandmarker.detectForVideo(video, performance.now());
}

function loop() {
  const result = handLandmarker.detectForVideo(video, performance.now());

  // <-- paste the "const lm = ..." block here

  requestAnimationFrame(loop);
}

