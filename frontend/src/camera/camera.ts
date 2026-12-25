export async function startCamera(video: HTMLVideoElement): Promise<boolean> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 1280, height: 720 },
      audio: false,
    });
    video.srcObject = stream;
    await video.play();
    return true;
  } catch (err) {
    showCameraError(err);
    return false;
  }
}

export function stopCamera(video: HTMLVideoElement): void {
  const stream = video.srcObject as MediaStream | null;
  stream?.getTracks().forEach((track) => track.stop());
  video.srcObject = null;
}

function showCameraError(err: unknown): void {
  const name = err instanceof DOMException ? err.name : "";
  let message = "Could not start the camera.";
  if (name === "NotAllowedError") {
    message = "Camera blocked. Click the camera icon in the address bar and allow it.";
  } else if (name === "NotFoundError") {
    message = "No camera found. Plug one in and reload.";
  } else if (name === "NotReadableError") {
    message = "Camera is busy. Close other apps using it and reload.";
  }
  const box = document.getElementById("camera-error");
  if (box) box.textContent = message;
}