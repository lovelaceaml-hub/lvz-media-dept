import test from 'node:test';
import assert from 'node:assert/strict';
import {photoVars, applyPhotoMotion} from './photo-motion.mjs';

test('photo motion bounds and easing', () => {
  assert.equal(photoVars('zoom', 1)['--photo-zoom'], '1.26');
  assert.equal(photoVars('pan', .5)['--photo-pan'], '0%');
  assert.equal(photoVars('reveal', 2)['--photo-reveal'], '100%');
  assert.throws(() => photoVars('zoom', NaN), RangeError);
});
test('motion updates CSS properties without replacing the element', () => {
  const values = {};
  applyPhotoMotion({style: {setProperty: (k, v) => {values[k] = v;}}}, 'stack', 0);
  assert.equal(values['--photo-pan'], '-4.5%');
  assert.equal(values['--photo-fade'], '0');
});
