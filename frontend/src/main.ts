import './style.css';
import { Viewer } from './viewer/viewer';
import { startCamera } from './camera/camera';
import { initHandTracker, detectHands } from './vision/handTracker';
import { drawHand, drawZone, drawRing } from './vision/overlay';
import { extractFeatures, handSpeed } from './gestures/features';
import { classify, type Features } from './gestures/classifier';
import { GestureSmoother } from './gestures/smoother';
import { SwipeDetector } from './gestures/swipe';
import { SafetyGuard } from './safety/machine';
import { inZone } from './safety/zone';
import { DebugPanel } from './ui/debugPanel';
import { Hud } from './ui/hud';
import { IntentResolver } from './agent/pipeline';
import { route } from './agent/router';
import { MOTION_CONFIG } from './config';
import type { Landmark } from './types';
import { createHelp } from './ui/help';

const video = document.getElementById('video') as HTMLVideoElement;
const canvas = document.getElementById('overlay') as HTMLCanvasElement;
const fpsBox = document.getElementById('fps') as HTMLDivElement;

const smoother = new GestureSmoother();
const swiper = new SwipeDetector();
const guard = new SafetyGuard();
const panel = new DebugPanel();
const hud = new Hud();
const viewer = new Viewer();
const resolver = new IntentResolver();

let previousHand: Landmark[] | null = null;
let previousTime = 0;
let frames = 0;
let lastTick = performance.now();

function toFeatures(hand: Landmark[], handScore: number): Features {
  const aspect = video.videoWidth / video.videoHeight;
  const { extended, palmSize, pinchRatio } = extractFeatures(hand, aspect);
  const size = palmSize || 1;
  const wrist = hand[0];
  const tip = hand[8];

  return {
    fingers: extended,
    pinchRatio,
    indexReach:
      Math.hypot((tip.x - wrist.x) * aspect, tip.y - wrist.y, (tip.z - wrist.z) * aspect) / size,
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
      const aspect = video.videoWidth / video.videoHeight;
      const features = toFeatures(hand, result.handedness[0]?.[0]?.score ?? 0);
      const { gesture, confidence } = classify(features);
      const stable = smoother.update(gesture);
      const swipe = swiper.update(hand[0].x, hand[0].y, now, stable === 'OPEN_PALM');
      const speed = previousHand
        ? handSpeed(previousHand, hand, now - previousTime, aspect)
        : 0;
      const engaged = guard.state === 'ENGAGED' || guard.state === 'COOLDOWN';
      const move = resolver.update(stable, hand, aspect, engaged);

      const decision = guard.send({
        type: 'GESTURE',
        intent: move.intent,
        inZone: inZone(hand[9]),
        confidence: features.handScore,
        moving: move.intent === 'PALM' && speed > MOTION_CONFIG.stillSpeed,
        now,
      });

      drawRing(canvas, hand[9], guard.progress(now));
      hud.update(guard.state, decision);
      if (decision) route(viewer, decision, move);
      if (decision?.type === 'execute') resolver.done();
      panel.update(stable, confidence, features.pinchRatio, swipe);
    } else {
      smoother.reset();
      swiper.reset();
      resolver.reset();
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
viewer.load('/slices/mrhead');

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp') viewer.scroll(1);
  if (e.key === 'ArrowDown') viewer.scroll(-1);
  if (e.key === '+' || e.key === '=') viewer.zoom(1.25);
  if (e.key === '-') viewer.zoom(0.8);
  if (e.key === 'r') viewer.reset();
});