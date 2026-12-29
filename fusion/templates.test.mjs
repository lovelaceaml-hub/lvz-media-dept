import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const names = ['base.lua','departure.lua','drum.lua','fan.lua','glass.lua',
  'glint.lua','grid.lua','homeletters.lua','miniature.lua','pan.lua','portrait-orbit.lua','road.lua','shallow-arc.lua','title.lua','type-roll.lua','wave.lua','window.lua'];
function balanced(source) {
  const stack = [];
  let quote = null;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quote) {
      if (c === '\\') { i++; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '-' && source[i+1] === '-') {
      while (i < source.length && source[i] !== '\n') i++;
      continue;
    }
    if ('([{'.includes(c)) stack.push(c);
    else if (')]}'.includes(c)) {
      if ('([{'.indexOf(stack.pop()) !== ')]}'.indexOf(c)) return false;
    }
  }
  return !quote && stack.length === 0;
}
for (const name of names) {
  test(name + ' has safe template structure', () => {
    const src = readFileSync(new URL(name, import.meta.url), 'utf8');
    assert.ok(balanced(src), 'unbalanced delimiters');
    assert.doesNotMatch(src, /https?:\/\/|\/Users\/|\/var\/|os\.execute|io\.popen|dofile|require\s*\(|RemoveTool|DeleteTool|SaveFile|Render\(/i);
    for (const token of src.match(/__[A-Z0-9_]+__/g) || []) {
      assert.match(token, /^__(?:(?:PIC|W|H)[1-9]|P(?:0[1378]|15))__$/);
    }
  });
}
