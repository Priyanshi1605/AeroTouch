import { initialView, pan, reset, scroll, zoom, type ViewState } from './viewState';

interface Manifest {
  title: string;
  files: string[];
}

const PRELOAD = 5; // neighbouring slices loaded ahead on each side

export class Viewer {
  private canvas = document.createElement('canvas');
  private images = new Map<number, HTMLImageElement>();
  private manifest: Manifest | null = null;
  private folder = '';
  private view: ViewState = initialView(1);

  constructor() {
    this.canvas.width = this.canvas.height = this.view.size;
    this.canvas.style.cssText =
      'position:fixed;right:8px;top:120px;z-index:5;width:min(38vw,512px,calc(100vh - 130px));background:#000;';
    document.body.appendChild(this.canvas);
  }

  async load(folder: string): Promise<void> {
    try {
      const response = await fetch(`${folder}/manifest.json`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      this.manifest = (await response.json()) as Manifest;
      this.folder = folder;
      this.view = initialView(this.manifest.files.length, this.view.size);
      this.draw();
    } catch (error) {
      console.error('Could not load the study:', error);
      this.message('Could not load the scan');
    }
  }

  scroll(delta: number): void {
    this.apply(scroll(this.view, delta));
  }
  zoom(factor: number): void {
    this.apply(zoom(this.view, factor));
  }
  pan(dx: number, dy: number): void {
    this.apply(pan(this.view, dx, dy));
  }
  reset(): void {
    this.apply(reset(this.view));
  }

  private apply(next: ViewState): void {
    this.view = next;
    this.draw();
  }

  private image(index: number): HTMLImageElement {
    let img = this.images.get(index);
    if (!img) {
      img = new Image();
      // redraw when it arrives, but only if the user is still on this slice
      img.onload = img.onerror = () => {
        if (index === this.view.index) this.draw();
      };
      img.src = `${this.folder}/${this.manifest!.files[index]}`;
      this.images.set(index, img);
    }
    return img;
  }

  private draw(): void {
    if (!this.manifest) return;
    const { index, count, zoom: z, panX, panY, size } = this.view;

    for (let i = index - PRELOAD; i <= index + PRELOAD; i++) {
      if (i >= 0 && i < count) this.image(i);
    }

    const img = this.image(index);
    if (!img.complete) return;
    if (img.naturalWidth === 0) return this.message(`Slice ${index + 1} is missing`);

    const ctx = this.canvas.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);
    const width = size * z;
    ctx.drawImage(img, (size - width) / 2 + panX, (size - width) / 2 + panY, width, width);

    ctx.fillStyle = '#fff';
    ctx.font = '16px sans-serif';
    ctx.fillText(`${this.manifest.title}  ${index + 1}/${count}  x${z.toFixed(1)}`, 10, 22);
  }

  private message(text: string): void {
    const ctx = this.canvas.getContext('2d')!;
    ctx.clearRect(0, 0, this.view.size, this.view.size);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText(text, 20, this.view.size / 2);
  }
}