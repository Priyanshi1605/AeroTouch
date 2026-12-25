import './style.css';
import { startCamera } from "./camera/camera";
import { initHandTracker, detectHands } from "./vision/handTracker";
import { drawHand, drawZone } from "./vision/overlay";

const video = document.getElementById("video") as HTMLVideoElement;
const canvas = document.getElementById("overlay") as HTMLCanvasElement;
const fpsBox = document.getElementById("fps") as HTMLDivElement;

let frames = 0;
let lastTick = performance.now();

function loop(): void {
  const result = detectHands(video);
  if (result) {
    drawHand(canvas, result.landmarks[0] ?? null);
    drawZone(canvas);
  }
  frames++;
  const now = performance.now();
  if (now - lastTick >= 1000) {
    fpsBox.textContent = `FPS: ${frames}`;
    frames = 0;
    lastTick = now;
  }
  requestAnimationFrame(loop);
}

async function main(): Promise<void> {
  const ok = await startCamera(video);
  if (!ok) return;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  await initHandTracker();
  loop();
}

main();