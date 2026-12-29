// Shared CSS properties for a normalized photo study.
export function photoVars(kind, p) {
  if (!Number.isFinite(p)) throw new RangeError('Invalid progress');
  p = Math.max(0, Math.min(1, p));
  const q = p * p * (3 - 2 * p);
  const zoom = 1 + q * (kind === 'zoom' ? .26 : .12);
  const pan = ['pan', 'stack'].includes(kind) ? (q - .5) * 9 : 0;
  return {'--photo-zoom': String(zoom), '--photo-pan': pan + '%',
    '--photo-reveal': (q * 100) + '%', '--photo-fade': String(q)};
}
export function applyPhotoMotion(element, kind, p) {
  for (const [key, value] of Object.entries(photoVars(kind, p))) {
    element.style.setProperty(key, value);
  }
}
