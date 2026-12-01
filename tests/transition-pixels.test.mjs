import {test} from 'node:test';import assert from 'node:assert/strict';
import {detectPlanetLimbs,brightnessDip,exclusionFraction} from '../scripts/transition-pixels.mjs';
function picture(circles){const w=240,h=150,b=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=2;for(const c of circles)v+=Math.round(160*(c.gain??1)*Math.exp(-(((Math.hypot(x-c.x,y-c.y)-c.r)/1.5)**2)));const k=(y*w+x)*4;b[k]=b[k+1]=b[k+2]=Math.min(255,v);b[k+3]=255;}return b;}
test('limb detector rejects an offset frozen second planet, including dim ghosts',()=>{assert.equal(detectPlanetLimbs(picture([{x:75,y:75,r:40}]),240,150).length,1);assert(detectPlanetLimbs(picture([{x:75,y:75,r:40},{x:145,y:82,r:42,gain:.4}]),240,150).length>1);assert(detectPlanetLimbs(picture([{x:100,y:75,r:40},{x:125,y:75,r:40,gain:.4}]),240,150).length>1);assert.equal(detectPlanetLimbs(picture([]),240,150).length,0);});
test('brightness dip is judged against both endpoints; exclusions clip to the viewport',()=>{assert.equal(brightnessDip([.09,.03,.09],.1,.09),1);assert.equal(brightnessDip([.08,.07],.1,.09),-1);assert.equal(exclusionFraction({left:-100,top:0,right:100,bottom:100},200,100),.5);assert(exclusionFraction({left:0,top:0,right:200,bottom:100},200,100)>.5);});

import {readFile} from 'node:fs/promises';
test('one live PathHandoff owns transitions without frozen frame targets',async()=>{
 const runtime=await readFile('src/components/stage/runtime.ts','utf8')+await readFile('src/components/stage/handoff.ts','utf8'),scene=await readFile('src/components/stage/scene.ts','utf8')+await readFile('src/components/stage/shaders/post.ts','utf8');
 assert.equal((runtime.match(/new PathHandoff\(/g)||[]).length,1);
 assert.match(runtime,/function requestHandoff\(/);
 // History is a selectable sky technique, never a transition owner or a globe snapshot.
 assert.doesNotMatch(runtime,/tHistory|uHistoryMix/);
 assert.match(scene,/uTechniqueHistory:\{value:0\}/);
 assert.match(scene,/smoothstep\(1\.08,1\.3,length\(d\)\)/);
 assert.doesNotMatch(runtime+scene,/uArrival(?:Mix|Texture)|captureArrival|arrivalTarget|snapshotTarget|new SoftChoice\(/);
});
