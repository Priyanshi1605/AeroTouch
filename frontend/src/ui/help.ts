const LINES = [
  'Open palm, held still 2s: unlock or lock',
  'Index up, high or low in box: next or previous slice',
  'Index sideways, open or close thumb: zoom',
  'Open palm, moving: move the zoomed image',
  'Fist, then thumbs up: reset (thumbs down cancels)',
  'Press H to close',
];

export function createHelp(): void {
  const box = document.createElement('div');
  box.style.cssText =
    'position:fixed;inset:0;margin:auto;width:max-content;height:max-content;display:none;' +
    'z-index:20;background:#000;padding:24px;border-radius:12px;line-height:1.8;white-space:pre-line;';
  box.textContent = LINES.join('\n');
  document.body.appendChild(box);

  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'h') {
      box.style.display = box.style.display === 'none' ? 'block' : 'none';
    }
  });
}