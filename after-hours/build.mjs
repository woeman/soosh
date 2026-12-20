// Generate the hosted entry. The original game and its save remain separate.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const base=new URL('./',import.meta.url);
const read=(file)=>readFileSync(new URL(file,base),'utf8');
let html=read('src/shell.html');
for(const [key,file] of Object.entries({NIGHT:'night.css',STYLE:'style.css',LOGIC:'logic.js',ART:'art.js',GAME:'game.js'})){
  html=html.replace(`/*@@${key}@@*/`,()=>read('src/'+file));
}
html=html.replace('%%KITCHEN_ART%%','src/kitchen.webp');
if(existsSync(new URL('src/cool-room.webp',base))){
  html=html.replace('</style>',":root{--cold-plate:url('src/cool-room.webp')}</style>");
}
if(existsSync(new URL('src/intro-3d.mp4',base))){
  html=html.replace('<video id="spatial-intro"','<video id="spatial-intro" data-src="src/intro-3d.mp4"');
}
writeFileSync(new URL('index.html',base),html.trimEnd()+'\n');
