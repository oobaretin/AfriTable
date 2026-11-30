/** Shared motion timing (ms). Mirrors `src/styles/motion-tokens.css`. */

export const MOTION_MS = {
  instant: 0,
  fast: 150,
  base: 250,
  slow: 400,
} as const;

export const MOTION_EASE = {
  out: [0.22, 1, 0.36, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
  spring: [0.34, 1.56, 0.64, 1] as const,
};

export function resolveDuration(ms: number, prefersReducedMotion: boolean): number {
  return prefersReducedMotion ? 0 : ms;
}