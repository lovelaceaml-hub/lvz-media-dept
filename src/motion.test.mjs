import test from 'node:test';
import assert from 'node:assert/strict';
import {frameAt, progress, ease, interpolate, carousel} from './motion.mjs';

test('frame bounds clamp and reject invalid ranges', () => {
  assert.equal(progress(-5, 0, 30), 0);
  assert.equal(progress(60, 0, 30), 1);
  assert.throws(() => progress(0, 1, 1), RangeError);
  assert.throws(() => progress(NaN, 0, 1), RangeError);
});
test('easing preserves endpoints and midpoint', () => {
  assert.equal(ease(0), 0);
  assert.equal(ease(0.5), 0.5);
  assert.equal(ease(1), 1);
  assert.equal(interpolate(15, 0, 30, 2, 4), 3);
});
test('carousel moves focus and maintains bounded opacity', () => {
  const options = {first: 0, last: 30, count: 5};
  const start = carousel({...options, frame: 0});
  const end = carousel({...options, frame: 30});
  assert.equal(start[0].scale, 1);
  assert.equal(end[4].scale, 1);
  assert.equal(end[4].x, 0);
  assert.ok(end.every(card => card.opacity >= 0 && card.opacity <= 1));
  assert.throws(() => carousel({...options, count: 0, frame: 0}), RangeError);
});

test('seconds use the requested frame rate', () => {
  assert.equal(frameAt(2), 60);
  assert.equal(frameAt(2, 24), 48);
  assert.throws(() => frameAt(-1), RangeError);
});
