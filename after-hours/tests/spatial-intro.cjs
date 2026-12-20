/* Exercise the actual V3 launch function with video-device and clock doubles. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('src/game.js','utf8');
const a=code.indexOf('  let endFilm = null;'),z=code.indexOf('  async function kitchenFilm(',a);
assert.ok(a>=0&&z>a);
const unit=code.slice(a,z);
function create({fail=false,reduced=false,source=true,skipSpatial=false}={}){
  let raf=()=>{},timer=()=>{},calls=[];
  const v=new EventTarget();
  Object.assign(v,{hidden:true,currentTime:0,dataset:{src:source?'video':undefined},getAttribute:()=>null,
   pause:()=>calls.push('pause'),play:()=>fail?Promise.reject('cannot play'):Promise.resolve(),
   classList:{add:n=>calls.push('class:'+n),remove:n=>calls.push('remove:'+n)}});
  const skip={hidden:true}, cv={focus:()=>calls.push('focus')};
  const c=vm.createContext({v,skip,cv,reduced,save:{skipSpatial},mode:'title',$:q=>q==='#skip'?skip:v,
    Sfx:{crateSeat:()=>calls.push('crate'),ding:()=>calls.push('ding')},
    layout:()=>calls.push('layout'),showHud:on=>calls.push('hud:'+on),document:{activeElement:skip},
    setTimeout:f=>{timer=f;return 1},clearTimeout:()=>{},cancelAnimationFrame:()=>{},
    requestAnimationFrame:f=>{raf=f;return 1},Music:{play:()=>{}}});
  vm.runInContext(unit+';this.launch=spatialIntro;this.skipNow=()=>endFilm?.();',c);
  return {calls,v,skip,c,videoAt:t=>{v.currentTime=t;raf()},timeout:()=>timer()};
}
(async()=>{
  let x=create();const result=x.c.launch();await Promise.resolve();
  assert.equal(x.v.hidden,false);assert.equal(x.skip.hidden,false);
  x.videoAt(1.32);x.videoAt(2.11);x.videoAt(5.1);x.videoAt(5.12);
  assert.deepEqual(x.calls.slice(0,6),['hud:false','crate','ding','hud:true','layout','class:spatial-reveal']);
  assert.equal(x.calls.filter(x=>x==='layout').length,1);
  x.v.dispatchEvent(new Event('ended'));await result;assert.equal(x.v.hidden,true);assert.equal(x.skip.hidden,true);
  x=create();const skipped=x.c.launch();await Promise.resolve();x.c.skipNow();await skipped;assert.equal(x.v.hidden,true);assert.ok(x.calls.includes('hud:true'));
  x=create({fail:true});await x.c.launch();assert.ok(x.calls.includes('hud:true'));
  x=create({reduced:true});await x.c.launch();assert.equal(x.v.hidden,true);assert.deepEqual(x.calls,[]);
  x=create({skipSpatial:true});await x.c.launch();assert.equal(x.v.hidden,true);
  x=create({source:false});await x.c.launch();assert.equal(x.skip.hidden,true);
  x=create();const expired=x.c.launch();await Promise.resolve();x.timeout();await expired;assert.equal(x.v.hidden,true);
  console.log('Spatial intro: normal end, timed cues and reveal, skip, reduced motion, missing file, rejected playback and timeout pass.');
})().catch(e=>{console.error(e);process.exit(1)});
