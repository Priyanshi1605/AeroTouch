import './style.css';
import { startCamera } from './camera/camera';
import { initHandTracker, detectHands } from './vision/handTracker';
import { drawHand, drawZone, drawRing } from './vision/overlay';
import { extractFeatures, handSpeed } from './gestures/features';
import { classify, type Features, type Gesture } from './gestures/classifier';
import { GestureSmoother } from './gestures/smoother';
import { SwipeDetector, type Swipe } from './gestures/swipe';
import { SafetyGuard, type Intent } from './safety/machine';
import { inZone } from './safety/zone';
import { DebugPanel } from './ui/debugPanel';
import { Hud } from './ui/hud';
import { MOTION_CONFIG } from './config';
import type { Landmark } from './types';

const video = document.getElementById('video') as HTMLVideoElement;
const canvas = document.getElementById('overlay') as HTMLCanvasElement;
const fpsBox = document.getElementById('fps') as HTMLDivElement;

const smoother = new GestureSmoother();
const swiper = new SwipeDetector();
const guard = new SafetyGuard();
const panel = new DebugPanel();
const hud = new Hud();

let previousHand: Landmark[] | null = null;
let previousTime = 0;
let frames = 0;
let lastTick = performance.now();

// POINT, PINCH and TWO_FINGERS are placeholders until Phase 4 adds movement
const INTENTS: Record<Gesture, Intent | null> = {
  OPEN_PALM: 'PALM',
  POINT: 'SCROLL_NEXT',
  PINCH: 'ZOOM_IN',
  TWO_FINGERS: 'PAN',
  FIST: 'RESET_VIEW',
  THUMBS_UP: 'CONFIRM',
  THUMBS_DOWN: 'CANCEL',
  NONE: null,
};

function toIntent(gesture: Gesture, swipe: Swipe | null): Intent | null {
  if (swipe) return swipe === 'SWIPE_RIGHT' ? 'SERIES_NEXT' : 'SERIES_PREV';
  return INTENTS[gesture];
}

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
    const now = performance.now();
    drawHand(canvas, hand);
    drawZone(canvas);

    if (hand) {
      const features = toFeatures(hand, result.handedness[0]?.[0]?.score ?? 0);
      const { gesture, confidence } = classify(features);
      const stable = smoother.update(gesture);
      const swipe = swiper.update(hand[0].x, hand[0].y, now, stable === 'OPEN_PALM');
      const speed = previousHand
        ? handSpeed(previousHand, hand, now - previousTime, video.videoWidth / video.videoHeight)
        : 0;
      const intent = toIntent(stable, swipe);

      const decision = guard.send({
        type: 'GESTURE',
        intent,
        inZone: inZone(hand[9]),
        confidence: features.handScore,
        // only the palm must be still; scroll, zoom and pan need movement
        moving: intent === 'PALM' && speed > MOTION_CONFIG.stillSpeed,
        now,
      });

      drawRing(canvas, hand[9], guard.progress(now));
      hud.update(guard.state, decision);
      panel.update(stable, confidence, features.pinchRatio, swipe);
    } else {
      smoother.reset();
      swiper.reset();
      hud.update(guard.state, guard.send({ type: 'HAND_LOST', now }));
      panel.update('NONE', 0, 0, null);
    }

    previousHand = hand;
    previousTime = now;
  }

  frames++;
  const time = performance.now();
  if (time - lastTick >= 1000) {
    fpsBox.textContent = `FPS: ${frames}`;
    frames = 0;
    lastTick = time;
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