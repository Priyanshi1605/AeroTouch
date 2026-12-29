import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import { HandLandmarker } from "@mediapipe/tasks-vision";
import { ZONE_CONFIG } from "../config";

export function drawHand(
  canvas: HTMLCanvasElement,
  landmarks: NormalizedLandmark[] | null
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!landmarks) return;

  const toX = (x: number) => (1 - x) * canvas.width;
  const toY = (y: number) => y * canvas.height;

  ctx.strokeStyle = "#00e5ff";
  ctx.lineWidth = 3;
  for (const { start, end } of HandLandmarker.HAND_CONNECTIONS) {
    ctx.beginPath();
    ctx.moveTo(toX(landmarks[start].x), toY(landmarks[start].y));
    ctx.lineTo(toX(landmarks[end].x), toY(landmarks[end].y));
    ctx.stroke();
  }

  ctx.fillStyle = "#ffffff";
  for (const p of landmarks) {
    ctx.beginPath();
    ctx.arc(toX(p.x), toY(p.y), 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawZone(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { x, y, w, h } = ZONE_CONFIG;
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  // 1 - x - w mirrors the box to match the picture
  ctx.strokeRect((1 - x - w) * canvas.width, y * canvas.height, w * canvas.width, h * canvas.height);
  ctx.setLineDash([]);
}

export function drawRing(
  canvas: HTMLCanvasElement,
  point: NormalizedLandmark,
  progress: number
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx || progress <= 0) return;
  const start = -Math.PI / 2;
  ctx.strokeStyle = "#ffb300";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc((1 - point.x) * canvas.width, point.y * canvas.height, 40, start, start + progress * Math.PI * 2);
  ctx.stroke();
}