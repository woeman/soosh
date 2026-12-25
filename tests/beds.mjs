// Checks who gets a bed in the back garden: node tests/beds.mjs
import { createRequire } from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const Beds = require('../src/beds.js'), { LEVELS, TYPES } = require('../src/logic.js');
const K = TYPES.length, some = () => [...Array(K)].map(() => 5);

// an old save, with stars but no beds, gets one bed for each level cleared
let save = { stars: [3, 1, null, 2] };
Beds.mend(save, LEVELS, K);
assert.deepEqual(save.beds.map(b => b.l), [0, 1, 3]);
assert.equal(save.beds[0].k[0], 1, 'level 1 is about carrots');
assert.deepEqual(Beds.list(save).map(b => b.stars), [3, 1, 2]);

// levels can be cleared in any order, and beds never move or double up
const before = JSON.stringify(save.beds);
assert.equal(Beds.free(save, 7, LEVELS[7], some()), 3);
assert.equal(Beds.free(save, 0, LEVELS[0], some()), 0);
assert.equal(JSON.stringify(save.beds.slice(0, 3)), before);
Beds.mend(save, LEVELS, K);
assert.equal(save.beds.length, 4, 'mending twice changes nothing');

// more levels than today, and a good mix of veg
save = { stars: [] };
const many = [...Array(200)].map((_, i) => LEVELS[i % LEVELS.length]);
Beds.mend(save, many, K);
many.forEach((lv, l) => { save.stars[l] = 1 + (l % 3); const c = some().map((n, t) => ((lv.types || [...Array(lv.n).keys()]).includes(t) ? n + ((l * 7 + t) % 9) : 0)); assert.equal(Beds.free(save, l, lv, c), l); });
const count = [...Array(K)].map((_, t) => save.beds.filter(b => b.k[0] === t).length);
assert(count.every(n => n >= 8), 'every kind lives here: ' + count);

// nothing broken gets through
save = { stars: [2], beds: [{ l: 0, k: [1] }, null, { l: 0, k: [1, 99] }, { l: 'x', k: [1, 2] }] };
Beds.mend(save, LEVELS, K);
assert.deepEqual(save.beds.map(b => b.l), [0]);
console.log('Garden beds: all checks passed', count.join(' '));
