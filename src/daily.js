/* ===== Today's board: one a day, the same for everyone. It comes from the date alone, so nothing is fetched and nobody
   is counting: no streaks, no score to beat, no missed days. The boards are in src/daily-boards.js. No drawing here. ===== */
const Daily = (() => {
  const L = typeof Logic !== 'undefined' ? Logic : require('./logic.js');
  const DAYS = typeof SOOSH_DAYS !== 'undefined' ? SOOSH_DAYS : require('./daily-boards.js');
  const two = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; // the date on the player's own clock
  // Each year the same shapes come round with everyone in different places. Which veg stands where is only a
  // relabelling, so a board stays exactly as fair as when it was tested.
  function on(date) {
    const day = key(date), { ...lv } = DAYS[day.slice(5)], turn = (((date.getFullYear() - 2026) * 3) % 7 + 7) % 7, swap = t => (+t + turn) % 7;
    lv.types = lv.types.map(swap);
    if (lv.goal.collect) lv.goal = { ...lv.goal, collect: Object.fromEntries(Object.entries(lv.goal.collect).map(([t, n]) => [swap(t), n])) };
    return { id: 'day-' + day, day, ...lv };
  }
  // The veg that drop in later are fixed too: the same moves always bring the same newcomers, also after closing the
  // game half way. `draws` counts how far along that queue the board is.
  function deal(level, kept) {
    const g = kept ? L.Game.unpack(level, kept) : new L.Game(level, level.seed), next = L.mulberry(level.seed ^ 0x2c1b3c6d);
    g.draws = 0; g.rand = () => { g.draws++; return next(); };
    for (let k = kept ? kept.draws || 0 : 0; k > 0; k--) g.rand();
    return g;
  }
  return { key, on, deal };
})();
if (typeof module !== 'undefined') module.exports = Daily;
