export function frameAt(seconds, fps = 30) {
  if (!Number.isFinite(seconds) || seconds < 0 || !Number.isFinite(fps) || fps <= 0) throw new RangeError('Invalid timebase');
  return Math.round(seconds * fps);
}
// Frame-based motion helpers. Coordinates are normalized to the viewport.
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export function progress(frame, first, last) {
  if (![frame, first, last].every(Number.isFinite) || last <= first) throw new RangeError('Invalid frame range');
  return clamp((frame - first) / (last - first), 0, 1);
}
export function ease(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}
export function interpolate(frame, first, last, from, to) {
  return from + (to - from) * ease(progress(frame, first, last));
}
export function carousel({frame, first, last, count, from = 0, to = count - 1}) {
  if (!Number.isInteger(count) || count < 1 || ![from, to].every(n => Number.isFinite(n) && n >= 0 && n <= count - 1)) throw new RangeError('Invalid carousel');
  const focus = interpolate(frame, first, last, from, to);
  return Array.from({length: count}, (_, index) => {
    const offset = index - focus;
    const distance = Math.abs(offset);
    return {
      index,
      x: offset * 0.29,
      y: Math.min(distance, 3) * 0.025,
      scale: 1 / (1 + 0.28 * distance),
      opacity: clamp(1 - Math.max(0, distance - 1) * 0.35, 0, 1),
      depth: -distance
    };
  });
}
