/* ===== Who lives in the back garden. One bed per level cleared, in the order they were cleared, so a bed never moves.
   save.beds is a list of { l: level id, k: [who lives there, their friend] }. Ids, not places in the list, so beds survive
   levels being added or put in a new order. Stars stay in save.stars. No drawing here. ===== */
const Beds = (() => {
  // levels without an id are the first twelve
  const idOf = (l, level) => (level && level.id) || 'original-' + (l + 1);
  // the kind to plant: someone the level was about, and whoever the garden has fewest of
  function pick(beds, level, collected) {
    const count = new Array(collected.length).fill(0);
    beds.forEach(b => { count[b.k[0]] += 2; count[b.k[1]] += 1; });
    const freed = collected.map((n, t) => t).filter(t => collected[t] > 0).sort((a, b) => collected[b] - collected[a]);
    const goal = Object.keys((level.goal && level.goal.collect) || {}).map(Number).filter(t => collected[t] > 0);
    const rarest = list => list.slice().sort((a, b) => count[a] - count[b])[0];
    const main = rarest(goal.length ? goal : freed.slice(0, 4));
    const friend = rarest(freed.filter(t => t !== main));
    return main === undefined ? [1, 3] : [main, friend === undefined ? main : friend];
  }
  // a level was cleared: give it a bed unless it has one. Returns the bed's place in the list.
  function free(save, l, level, collected) {
    const id = idOf(l, level), at = save.beds.findIndex(b => b.l === id);
    if (at >= 0) return at;
    save.beds.push({ l: id, k: pick(save.beds, level, collected) });
    return save.beds.length - 1;
  }
  // a save from before the garden existed has stars but no beds. Broken entries are dropped.
  // save.stars must already be in the order of `levels`.
  function mend(save, levels, kinds) {
    save.beds = (Array.isArray(save.beds) ? save.beds : []).filter(b => b && typeof b.l === 'string' && Array.isArray(b.k) && b.k.length === 2 && b.k.every(t => Number.isInteger(t) && t >= 0 && t < kinds));
    (save.stars || []).forEach((s, l) => {
      if (!s || !levels[l]) return;
      const types = levels[l].types || [...Array(levels[l].n || 5).keys()];
      free(save, l, levels[l], [...Array(kinds).keys()].map(t => (types.includes(t) ? 1 : 0)));
    });
    Object.keys(save.kept || {}).forEach(id => { if (save.kept[id]) free(save, -1, { id }, new Array(kinds).fill(1)); });
  }
  // a bed stays even if its level is no longer in the game; save.kept holds stars from such levels
  const list = (save, levels) => {
    const at = new Map(levels.map((lv, l) => [idOf(l, lv), l]));
    return save.beds.map(b => ({ stars: (save.stars || [])[at.get(b.l)] || (save.kept || {})[b.l] || 1, kinds: b.k }));
  };
  return { free, mend, list, pick };
})();
if (typeof module !== 'undefined') module.exports = Beds;
