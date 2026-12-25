import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import { HandLandmarker } from "@mediapipe/tasks-vision";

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
  const w = canvas.width * 0.6;
  const h = canvas.height * 0.7;
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.strokeRect((canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  ctx.setLineDash([]);
}

