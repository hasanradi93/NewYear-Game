export type QualityTier = 'high' | 'medium' | 'low';

export const prefersReducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Automated tests add ?qa=1. It exposes read-only game state and keeps test visits out of the statistics. */
export const isQa = (): boolean => new URLSearchParams(window.location.search).has('qa');

let answer3d: boolean | null = null;

/** Some old phones and locked-down office computers cannot draw 3D at all. Asked once, then remembered. */
export function canDraw3d(): boolean {
  if (answer3d === null) {
    const gl = document.createElement('canvas').getContext('webgl2');
    answer3d = gl !== null;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return answer3d;
}

/** A rough first guess. The 3D stage keeps adjusting its resolution while the game runs. */
export function detectQuality(): QualityTier {
  const forced = new URLSearchParams(window.location.search).get('quality');
  if (forced === 'high' || forced === 'medium' || forced === 'low') return forced;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  if (cores <= 4 && memory <= 2) return 'low';
  if (cores <= 6 || memory <= 4) return 'medium';
  return 'high';
}
