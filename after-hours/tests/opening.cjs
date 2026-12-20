const assert=require('node:assert/strict'), fs=require('node:fs'), {Game,LEVELS}=require('../src/logic.js');
const code=fs.readFileSync('src/game.js','utf8');
const from=code.indexOf('const LEVELS = [');
const slice=code.slice(from,code.indexOf('];',from)+2);
const scenes=new Function('Original',slice+';return LEVELS;')(LEVELS);
assert.equal(scenes.length,12);
for (const l of scenes.slice(0,2)) {
 const g=new Game(l,l.seed);
 assert.equal(g.findRuns().length,0);
 assert.ok(g.findMoves().length>=3);
 let moves=0;
 while(!g.won()&&g.movesLeft>0){
  const m=g.bestMove();assert.ok(m);assert.equal(g.swap(...m),true);
  while(g.next()) {} moves++;
 }
 assert.ok(g.won(),l.title);
 console.log(l.title,moves,'moves');
}
const first=new Game(scenes[0],scenes[0].seed);
assert.ok(first.findMoves().some(m=>{const g=first.clone(12345);g.swap(...m);g.next();return g.collected[1]>=3}));
const ice=new Game(scenes[1],scenes[1].seed);
assert.equal(ice.frostStart,6);
assert.equal(ice.goalList()[0].kind,'frost');
console.log('opening: pass');
