// Runs many games at once, one worker per processor core.
import { Worker, isMainThread, parentPort } from 'worker_threads';
import { availableParallelism } from 'os';
import { fileURLToPath } from 'url';
import { play, summarise } from './players.mjs';
const BATCH = 50;
if (!isMainThread) parentPort.on('message', j => {
  const runs = []; for (let k = 0; k < j.count; k++) runs.push(play(j.level, j.seed + k, j.who));
  parentPort.postMessage({ key: j.key, runs });
});
// games: { newcomer: 100, casual: 100, puzzler: 50 }. Same levels and counts always give the same result.
export async function simulate(levels, games, { cores = availableParallelism(), onDone } = {}) {
  const jobs = [], got = new Map(), result = {};
  levels.forEach(level => { result[level.id] = {}; for (const who in games) { got.set(level.id + '|' + who, { need: games[who], runs: [] }); for (let k = 0; k < games[who]; k += BATCH) jobs.push({ key: level.id + '|' + who, level, who, seed: 1 + k * 7919, count: Math.min(BATCH, games[who] - k) }); } });
  let next = 0, done = 0;
  await Promise.all([...Array(Math.min(cores, jobs.length))].map(() => new Promise((res, rej) => {
    const w = new Worker(fileURLToPath(import.meta.url));
    const feed = () => { if (next < jobs.length) w.postMessage(jobs[next++]); else { w.terminate(); res(); } };
    w.on('error', rej);
    w.on('message', m => { const g = got.get(m.key); g.runs.push(...m.runs); if (g.runs.length >= g.need) { const [id, who] = m.key.split('|'); result[id][who] = summarise(g.runs); g.runs = { length: Infinity }; if (Object.keys(result[id]).length === Object.keys(games).length && onDone) onDone(id, ++done); } feed(); });
    feed();
  })));
  return result;
}
