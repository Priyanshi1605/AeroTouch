import './style.css';
import { startCamera } from './camera/camera';
import { initHandTracker, detectHands } from './vision/handTracker';
import { drawHand, drawZone } from './vision/overlay';
import { extractFeatures } from './gestures/features';
import { classify, type Features } from './gestures/classifier';
import { GestureSmoother } from './gestures/smoother';
import { SwipeDetector } from './gestures/swipe';
import { DebugPanel } from './ui/debugPanel';
import type { Landmark } from './types';

const video = document.getElementById('video') as HTMLVideoElement;
const canvas = document.getElementById('overlay') as HTMLCanvasElement;
const fpsBox = document.getElementById('fps') as HTMLDivElement;

const smoother = new GestureSmoother();
const swiper = new SwipeDetector();
const panel = new DebugPanel();

let frames = 0;
let lastTick = performance.now();

// Turns features.ts output into the shape classifier.ts expects
function toFeatures(hand: Landmark[], handScore: number): Features {
  const aspect = video.videoWidth / video.videoHeight;
  const { extended, palmSize, pinchRatio } = extractFeatures(hand, aspect);
  const size = palmSize || 1; // avoid dividing by zero
  const wrist = hand[0];
  const indexTip = hand[8];

  return {
    fingers: extended,
    pinchRatio,
    indexReach:
      Math.hypot(
        (indexTip.x - wrist.x) * aspect,
        indexTip.y - wrist.y,
        (indexTip.z - wrist.z) * aspect,
      ) / size,
    thumbDirY: (hand[4].y - hand[2].y) / size,
    handScore,
  };
}

function loop(): void {
  const result = detectHands(video);
  if (result) {
    const hand = result.landmarks[0] ?? null;
    drawHand(canvas, hand);
    drawZone(canvas);

    if (hand) {
      const features = toFeatures(hand, result.handedness[0]?.[0]?.score ?? 0);
      const { gesture, confidence } = classify(features);
      const stable = smoother.update(gesture);
      const swipe = swiper.update(hand[0].x, hand[0].y, performance.now(), stable === 'OPEN_PALM');
      if (swipe) console.log(swipe);
      panel.update(stable, confidence, features.pinchRatio, swipe);
    } else {
      smoother.reset();
      swiper.reset();
      panel.update('NONE', 0, 0, null);
    }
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

main().catch((error) => console.error('Startup failed:', error));