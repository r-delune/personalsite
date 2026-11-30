import test from 'node:test';
import assert from 'node:assert/strict';
import {sectionGlow} from '../src/components/stage/moon-glow.ts';
import {createHitFrame,prepareHits,hitAt} from '../src/components/stage/section-hits.ts';
import {prepareDirector,directorAt,createDirectorFrame} from '../src/components/stage/director.ts';
import {validStoryboard,type Storyboard} from '../src/components/stage/storyboard.ts';
import {selectWorlds,validSurfaceOverrides} from '../scripts/surface-worlds.mjs';
import {companions,toLab,deltaE} from '../src/components/stage/surface-colour.ts';
import {EarthLoadGate} from '../src/components/stage/surface-loading.ts';
const story=():Storyboard=>({version:1,title:'Test',artist:'',bpm:120,palette:['#d19061','#8c72c0'],peakAt:450,signature:'none',sections:[.2,.8,.85,.1,.9,.2].map((energy,i)=>({start:i*100,end:(i+1)*100,energy,dominant:i===3?'low':'high',character:i===3?'still':'driving',act:i===0?'intro':i===5?'outro':'rise'})),shots:Array.from({length:6},(_,i)=>({at:i*100,pose:i%5})),hits:[[300,.8,-1,.9,0,1]]});
test('everyday glow uses the actual hit inhale and landing; seeks suppress only accents',()=>{
 const s=story(),p=prepareHits({...s,hits:[[100,.8,1,1,2,1]]}),f=createHitFrame();
 hitAt(p,99,false,f);assert.equal(sectionGlow(f),f.inhale);assert.ok(sectionGlow(f)>0);
 hitAt(p,100.08,false,f);assert.equal(sectionGlow(f),f.strike);
 hitAt(p,101,false,f,101);assert.equal(sectionGlow(f),0);
});
test('evidence selection, flat floor, best Earth, spacing, coverage and determinism',()=>{
 const s=story();let log:any[]=[];const r=selectWorlds(s,null,'release','auto',undefined,x=>log.push(x));
 assert.equal(s.sections[3].surface?.[0],3);assert.equal(r.worlds.filter(w=>w.surface[0]===3).length,1);assert.ok(r.share<=.35);
 assert.ok(log[3].score>=1.6);assert.ok(Number.isFinite(log[3].z));
 const t=story();assert.deepEqual(selectWorlds(t,null,'release'),r);
 const flat=story();flat.hits=[];for(const s of flat.sections){s.energy=.4;s.character='still';}assert.equal(selectWorlds(flat,null,'flat').worlds.length,0);
 for(let i=1;i<s.sections.length;i++)if(s.sections[i].surface&&s.sections[i-1].surface)assert.notEqual(s.sections[i].surface![0],s.sections[i-1].surface![0]);
});
test('register uses relative band evidence with an absolute floor',()=>{
 const s=story();s.hits=[];const data={energy:[],high:[],low:[]} as Record<string,number[]>;
 for(let i=0;i<2400;i++){const sec=Math.floor(i/400);data.energy.push(s.sections[sec].energy*255);data.high.push((sec===3?.8:.2)*255);data.low.push((sec===3?.1:.7)*255);}
 const logs:any[]=[];selectWorlds(s,{data},'register','auto',undefined,x=>logs.push(x));assert.equal(logs[3].register,true);assert.ok(logs[3].deltaZ>=1);
});
test('saved overrides beat authored values; off beats auto; malformed data is rejected',()=>{
 const s=story();const r=selectWorlds(s,null,'x',{'3':[3,.6,2,20,3]},{'3':[1,.4,2,20,3]});assert.equal(s.sections[3].surface?.[0],1);assert.equal(r.worlds.find(w=>w.section===3)?.source,'saved');
 const off=story();assert.equal(selectWorlds(off,null,'x','off').worlds.length,0);
 assert.equal(validSurfaceOverrides({'3':[4,1,2,3,4]}),false);assert.throws(()=>selectWorlds(story(),null,'x',{'2':[3,1,2,90,3],'3':[3,1,2,90,3]}));
});
test('mixes only admit confirmed chapter boundaries',()=>{
 const s=story();s.mood='drift';assert.equal(selectWorlds(s,null,'mix').worlds.length,0);
 s.chapterStarts=[0,300];assert.ok(selectWorlds(s,null,'mix').worlds.every(w=>s.chapterStarts!.includes(s.sections[w.section].start)));
});
test('clock-pure persistent worlds survive seeks; only flourish is suppressed; one world at a time',()=>{
 const s=story();s.sections[3].surface=[3,.6,2,60,3];const p=prepareDirector(s),a=createDirectorFrame(),b=createDirectorFrame();
 directorAt(p,330,false,a);directorAt(p,330,false,b,330);assert.deepEqual(a.surface,b.surface);assert.equal(a.surface[0],3);assert.ok(a.surface[1]>.59);
 directorAt(p,300.08,false,a);directorAt(p,300.08,false,b,300.08);assert.ok(a.surface[2]>0);assert.equal(b.surface[2],0);assert.equal(a.surface[1],b.surface[1]);
 directorAt(p,330,true,a);assert.equal(a.surface[2],0);assert.equal(a.surface[4],0);assert.ok(Math.abs(a.surface[1]-.6)<1e-6);
});
test('entrances wait for inscriptions and cannot enter climax/storm; active worlds dim 30%',()=>{
 const s=story();s.signature='storm';s.sections[4].surface=[1,.5,2,30,3];s.sections[3].surface=[3,.6,2,95,3];s.peakAt=402;s.chapterStarts=[400];
 const p=prepareDirector(s),w=p.worlds.find(w=>w.section===4)!;assert.ok(w.start>=p.stormEnd);
 const a=createDirectorFrame();directorAt(p,395,false,a);assert.ok(a.surface[1]>.4&&a.surface[1]<.43);assert.equal(a.surface[0],3);
 const chapter=story();chapter.chapterStarts=[300];chapter.sections[3].surface=[3,.5,2,20,3];const c=prepareDirector(chapter).worlds[0];assert.equal(c.start,302.2);
});
test('legacy boards validate; surface arrays are bounded and optional',()=>{
 const s=story();assert.equal(validStoryboard(s),true);s.sections[3].surface=[3,.6,2,20,3];assert.equal(validStoryboard(s),true);s.sections[3].surface[0]=4;assert.equal(validStoryboard(s),false);
});
test('companions obey distance, lightness and chroma bounds for both cover tones',()=>{
 const palette=['#e68030','#664de5'];const derived=companions(palette);assert.equal(derived.length,2);assert.ok(derived.some(Boolean));
 derived.forEach((c,i)=>{if(!c)return;const actual=toLab(c),source=toLab(palette[i]);assert.ok(palette.every(p=>deltaE(actual,toLab(p))>=20));assert.ok(Math.abs(actual[0]-source[0])<=.08);assert.ok(Math.hypot(actual[1],actual[2])<=Math.hypot(source[1],source[2])+.001);});
 assert.deepEqual(companions(['#777777','#888888']),[null,null]);
});
test('lazy readiness skips a missed entrance; late data fades without a pop',()=>{
 const gate=new EarthLoadGate();assert.equal(gate.sample(3,300,299,false,0),0);assert.equal(gate.sample(3,300,300,false,1),0);assert.equal(gate.sample(3,300,301,true,2),0);
 gate.reset(3);assert.equal(gate.sample(3,300,330,true,10),0);assert.equal(gate.sample(3,300,331,true,10.75),.5);assert.equal(gate.sample(3,300,332,true,12),1);
});

test('mask orientation agrees for body and points at Atlantic, Africa and Australia',async()=>{
 const {createRequire}=await import('node:module');const {readFileSync}=await import('node:fs');const require=createRequire(import.meta.url),sharp=createRequire(require.resolve('astro/package.json'))('sharp');
 const {data,info}=await sharp('public/textures/earth-land.png').raw().toBuffer({resolveWithObject:true});
 const source=['common','points','points-main','body'].map(name=>readFileSync(`src/components/stage/shaders/${name}.ts`,'utf8')).join('\n');
 assert.match(source,/earthGeography\(materialPosition\)/);assert.match(source,/earthGeography\(ground\)/);assert.equal((source.match(/vec2 earthUV\(/g)||[]).length,1);
 const uv=(p:number[])=>{const u=.75-Math.atan2(p[2],p[0])/(2*Math.PI);return [u-Math.floor(u),Math.asin(Math.max(-1,Math.min(1,p[1])))/Math.PI+.5];};
 const sample=(p:number[])=>{const [u,v]=uv(p),x=Math.floor(u*info.width)%info.width,y=Math.min(info.height-1,Math.floor((1-v)*info.height));return data[(y*info.width+x)*info.channels]>127;};
 for(const [lon,lat,land] of [[-30,0,false],[20,0,true],[134,-25,true]] as const){
  const phi=lat*Math.PI/180,theta=(.25-lon/360)*Math.PI*2,point=[Math.cos(theta)*Math.cos(phi),Math.sin(phi),Math.sin(theta)*Math.cos(phi)];
  // Apply point spin/tilt, then body inverse tilt/spin, exactly as the shaders do.
  const spin=.4,tilt=.38,rot=[Math.cos(spin)*point[0]+Math.sin(spin)*point[2],point[1],-Math.sin(spin)*point[0]+Math.cos(spin)*point[2]];
  const normal=[rot[0],Math.cos(tilt)*rot[1]-Math.sin(tilt)*rot[2],Math.sin(tilt)*rot[1]+Math.cos(tilt)*rot[2]];
  const untilt=[normal[0],Math.cos(tilt)*normal[1]+Math.sin(tilt)*normal[2],-Math.sin(tilt)*normal[1]+Math.cos(tilt)*normal[2]];
  const body=[Math.cos(spin)*untilt[0]-Math.sin(spin)*untilt[2],untilt[1],Math.sin(spin)*untilt[0]+Math.cos(spin)*untilt[2]];
  assert.equal(sample(point),land,`${lon},${lat} point`);assert.equal(sample(body),land,`${lon},${lat} body`);
 }
});


test('Earth exits through the body before points, and permits no overlapping world frames',()=>{
 const s=story();s.sections[3].surface=[3,.6,2,20,3];s.sections[4].surface=[1,.5,2,20,3];const p=prepareDirector(s),f=createDirectorFrame(),w=p.worlds[0];
 directorAt(p,w.holdEnd+.8,false,f);assert.ok(Math.abs(f.surface[1]-.6)<1e-6);assert.ok(f.surface[4]>0&&f.surface[4]<1);
 directorAt(p,w.end-.5,false,f);assert.equal(f.surface[4],0);assert.ok(f.surface[1]>0&&f.surface[1]<.6);
 for(let t=0;t<600;t+=.125){directorAt(p,t,false,f);assert.ok(f.surface[1]>=0&&f.surface[1]<=1);assert.ok([0,1,3].includes(f.surface[0]));}
});

test('drift scales authored as well as automatic world strength',()=>{const s=story();s.mood='drift';s.sections[3].surface=[3,.6,2,20,3];assert.ok(Math.abs(prepareDirector(s).worlds[0].strength-.42)<1e-6);});
