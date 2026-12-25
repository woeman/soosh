// Is a candidate level well formed? Errors rule it out, warnings are for its designer to think about.
import { createRequire } from 'module';
const L = createRequire(import.meta.url)('../src/logic.js');
export const LAYERS = ['mask', 'frost']; // grids with one character per cell. Add a new obstacle's grid here.
export const GOALS = ['collect', 'frost', 'hand', 'score']; // and its goal here.
const FIELDS = ['id', 'name', 'idea', 'w', 'h', 'n', 'types', 'goal', 'hand', ...LAYERS];

export function check(lv) {
  const errors = [], warnings = [], W = lv.w || 8, H = lv.h || 8;
  if (!/^[a-z0-9-]{3,40}$/.test(lv.id || '')) errors.push('id must be a short-slug');
  if (!lv.name) errors.push('needs a name');
  Object.keys(lv).forEach(k => { if (!FIELDS.includes(k)) errors.push('unknown field ' + k); });
  if (W < 6 || W > 8 || H < 6 || H > 9) errors.push('board must be 6-8 wide and 6-9 tall');
  for (const k of LAYERS) if (lv[k] && (!Array.isArray(lv[k]) || lv[k].length !== H || lv[k].some(r => typeof r !== 'string' || r.length !== W))) errors.push(`${k} must be ${H} rows of ${W} characters`);
  if (lv.mask && lv.mask.some(r => /[^. ]/.test(r))) errors.push("mask uses only '.' (cell) and ' ' (gap)");
  if (lv.frost && lv.frost.some(r => /[^. 12]/.test(r))) errors.push("frost uses only '.', ' ', 1 and 2");
  const types = lv.types || [0, 1, 2, 3, 4, 5, 6].slice(0, lv.n || 5);
  if (types.length < 4 || types.length > 7 || new Set(types).size !== types.length || types.some(t => !L.TYPES[t])) errors.push('4 to 7 different kinds of veg');
  if (lv.hand) {
    const { x, reach, ...more } = lv.hand;
    if (!Number.isInteger(x) || x < 0 || x > W - 2 || !Number.isInteger(reach) || reach < 1 || reach > H - 2 || Object.keys(more).length) errors.push(`hand needs x 0 to ${W - 2} and reach 1 to ${H - 2}`);
    else if (reach > 5) warnings.push('a reach over 5 leaves little board to play on');
  } else if (lv.goal && lv.goal.hand) errors.push('hand goal but no hand');
  const goal = lv.goal || {}, kinds = Object.keys(goal);
  if (!kinds.length || kinds.some(k => !GOALS.includes(k))) errors.push('goal must be made of ' + GOALS.join(', '));
  Object.keys(goal.collect || {}).forEach(t => { if (!types.includes(+t)) errors.push('collects a kind that is not on the board: ' + t); });
  const parts = Object.keys(goal.collect || {}).length + kinds.filter(k => k !== 'collect').length;
  if (parts > 3) errors.push('at most 3 goals fit the top bar');
  if (errors.length) return { errors, warnings, info: {} };

  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !(lv.mask && lv.mask[y][x] === ' ');
  const cells = [], noLine = [], frosty = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) {
    cells.push([x, y]);
    const run = (dx, dy) => { let n = 1; for (let k = 1; on(x + dx * k, y + dy * k); k++) n++; for (let k = 1; on(x - dx * k, y - dy * k); k++) n++; return n; };
    const line = run(1, 0) >= 3 || run(0, 1) >= 3;
    if (!line) noLine.push([x, y]);
    const f = lv.frost && +lv.frost[y][x];
    if (f) { frosty.push(f); if (!line) errors.push(`frost at column ${x + 1}, row ${y + 1} can never be in a line of three`); }
  } else if (lv.frost && +lv.frost[y][x]) errors.push(`frost on a gap at column ${x + 1}, row ${y + 1}`);
  if (goal.frost && !frosty.length) errors.push('frost goal but no frost');
  if (!goal.frost && frosty.length) warnings.push('frost with no frost goal looks like a goal but is not');
  if (cells.length < 34) errors.push('fewer than 34 cells');
  if (noLine.length) warnings.push(noLine.length + ' cells can never be in a line of three');
  // separate islands of cells
  const seen = new Set(); let islands = 0;
  for (const [x0, y0] of cells) { if (seen.has(x0 + ',' + y0)) continue; islands++; const q = [[x0, y0]]; seen.add(x0 + ',' + y0); while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + a) + ',' + (y + b); if (on(x + a, y + b) && !seen.has(k)) { seen.add(k); q.push([x + a, y + b]); } } } }
  if (islands > 3) warnings.push(islands + ' separate islands');
  return { errors, warnings, info: { cells: cells.length, islands, frost: frosty.reduce((a, b) => a + b, 0), kinds: types.length } };
}
// 0 (nothing alike) to 1 (same board)
export function alike(a, b) {
  const W = 8, H = 9; let same = 0;
  const ch = (l, k, x, y) => { const v = l[k] && l[k][y] && l[k][y][x]; return v == null ? '.' : v; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (LAYERS.every(k => ch(a, k, x, y).replace(/[1-9]/, '1') === ch(b, k, x, y).replace(/[1-9]/, '1'))) same++;
  if (!a.hand !== !b.hand) return same / (W * H) * 0.85;
  const h = a.hand && b.hand ? 0.05 * Math.min(3, Math.abs(a.hand.x - b.hand.x) + Math.abs(a.hand.reach - b.hand.reach)) : 0;
  return same / (W * H) - h;
}
export const goalKind = l => Object.keys(l.goal).sort().join('+');
