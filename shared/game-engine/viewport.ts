export interface Viewport {
  width: number;
  height: number;
  /** Canvas pixels per CSS pixel. */
  scale: number;
  portrait: boolean;
  /** Space covered by phone notches and home bars, in CSS pixels. */
  safeTop: number;
  safeBottom: number;
}

function readInset(name: string): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name);
  return Number.parseFloat(value) || 0;
}

export function measure(host: HTMLElement, maxScale: number): Viewport {
  const width = Math.max(1, host.clientWidth);
  const height = Math.max(1, host.clientHeight);
  return {
    width,
    height,
    scale: Math.min(window.devicePixelRatio || 1, maxScale),
    portrait: height >= width,
    safeTop: readInset('--safe-top'),
    safeBottom: readInset('--safe-bottom'),
  };
}

/** Call `onChange` whenever the host changes size (rotation, browser bars, window resize). */
export function watchSize(host: HTMLElement, onChange: () => void): () => void {
  const observer = new ResizeObserver(() => onChange());
  observer.observe(host);
  return () => observer.disconnect();
}
