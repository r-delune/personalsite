// Reviews transition evidence.
import {readFile,readdir,writeFile,access} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {detectPlanetLimbs,imageBrightness,brightnessDip} from './transition-pixels.mjs';
const require=createRequire(import.meta.url),sharp=createRequire(require.resolve('astro/package.json'))('sharp'),root='.cache/transitions-review';
const versions=(process.env.REVIEW_VERSIONS??'pre47,plan47,final,phone-focus,phone-browse,desktop-browse').split(','),report=[];
for(const version of versions){
 let cases;try{cases=JSON.parse(await readFile(`${root}/${version}/cases.json`,'utf8'));}catch{continue;}
 for(const c of cases){const dir=`${root}/${version}/${c.name}`,metrics=JSON.parse(await readFile(dir+'/metrics.json','utf8')),files=(await readdir(dir+'/frames')).filter(f=>f.endsWith('.jpg')).sort();const rows=[],layers=[],cellHeight=c.phone?260:120,thumbHeight=cellHeight-20;
  const selected=metrics.filter(m=>m.at<=10);
  for(let i=0;i<selected.length;i++){
   const m=selected[i],file=m.file??'frames/'+files[i],src=dir+'/'+file;
   const {data,info}=await sharp(src).resize({width:240,height:240,fit:'inside'}).blur(.8).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   const limbs=detectPlanetLimbs(data,info.width,info.height),mean=imageBrightness(data);rows.push({at:m.at,mean,limbs});
   const left=(i%7)*160,top=Math.floor(i/7)*cellHeight;
   layers.push({input:await sharp(src).resize(160,thumbHeight,{fit:'contain',background:'#050608'}).jpeg().toBuffer(),left,top:top+20});
   layers.push({input:Buffer.from(`<svg width="160" height="20"><text x="4" y="14" fill="#dbe5e5" font-family="sans-serif" font-size="11">${m.at.toFixed(2)}s · rims ${limbs.length}</text></svg>`),left,top});
  }
  let before=rows[0].mean;try{const {data}=await sharp(dir+'/before.jpg').resize({width:240,height:240,fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});before=imageBrightness(data);}catch{}
  const after=rows.at(-1).mean,dip=brightnessDip(rows.map(r=>r.mean),before,after);
  const summary={version,name:c.name,before,after,lowest:Math.min(...rows.map(r=>r.mean)),dipAt:dip<0?null:rows[dip].at,maxLimbs:Math.max(...rows.map(r=>r.limbs.length)),limbFrames:rows.filter(r=>r.limbs.length===1).length,samples:rows};report.push(summary);
  await sharp({create:{width:1120,height:Math.ceil(selected.length/7)*cellHeight,channels:3,background:'#050608'}}).composite(layers).jpeg({quality:85}).toFile(dir+'/contact-sheet.jpg');
  console.log(version,c.name,'max limbs',summary.maxLimbs,'dip',summary.dipAt);
 }
}
await writeFile(root+'/pixels.json',JSON.stringify(report,null,2));
// Positive control from a real rendered frame: add a dim offset frozen globe.
// The image test must reject the bug even when the current camera uniforms agree.
try{
 const {data,info}=await sharp(root+'/final/tet-to-wevan/frames/0000.jpg').resize(240,150).blur(.8).ensureAlpha().raw().toBuffer({resolveWithObject:true}),ghost=Buffer.from(data);
 for(let y=0;y<info.height;y++)for(let x=0;x<info.width-70;x++)for(let c=0;c<3;c++){const i=(y*info.width+x)*4+c;ghost[i]=Math.min(255,ghost[i]+data[(y*info.width+x+70)*4+c]*.4);}
 const source=detectPlanetLimbs(data,info.width,info.height).length,injected=detectPlanetLimbs(ghost,info.width,info.height).length;
 if(source!==1||injected<=1)throw Error('Double-planet positive control failed');
 await sharp(ghost,{raw:{width:info.width,height:info.height,channels:4}}).png().toFile(root+'/injected-double-planet.png');
 await writeFile(root+'/positive-control.json',JSON.stringify({source,injected,ghostGain:.4,offset:70},null,2));
}catch(error){if(process.env.REVIEW_ASSERT)throw error;}
const finalCases=report.filter(r=>r.version==='final');
const html=`<!doctype html><meta charset="utf-8"><title>Transition review · pre-47 and final</title><style>body{background:#0b0c0e;color:#e5e7eb;font:16px system-ui;margin:32px}section{margin:48px 0}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}video,img{width:100%}button,a{color:#bce0e2}small{color:#acb6bc}</style><h1>Transition review</h1><p>Left: commit 9bec6bf. Right: final plan 48. Native playback time, 12 seconds per clip. Additional plan 47 references remain in the plan47 directory.</p><button onclick="document.querySelectorAll('video').forEach(v=>{v.currentTime=0;v.play()})">Play all pairs together</button>${finalCases.map(c=>`<section><h2>${c.name}</h2><p><a href="comparisons/${c.name}.webm">Download the combined side-by-side clip</a></p><div class="pair"><div><p>Pre-47 · 9bec6bf</p><video controls loop muted src="pre47/${c.name}/clip.webm"></video></div><div><p>Final</p><video controls loop muted src="final/${c.name}/clip.webm"></video></div></div><details><summary>Every quarter-second frame</summary><div class="pair"><img src="pre47/${c.name}/contact-sheet.jpg"><img src="final/${c.name}/contact-sheet.jpg"></div></details><small>Final: ${c.maxLimbs} maximum detected limb; brightness dip: ${c.dipAt??'none'}.</small></section>`).join('')}`;
await writeFile(root+'/index.html',html);
if(process.env.REVIEW_ASSERT){const checked=report.filter(r=>['final','phone-focus','phone-browse','desktop-browse'].includes(r.version));if(checked.length!==15)throw Error(`Incomplete final pixel matrix: ${checked.length}/15 scenarios`);for(const c of checked){if(c.maxLimbs>1)throw Error(`${c.version}/${c.name}: multiple planet limbs`);if(c.dipAt!==null)throw Error(`${c.version}/${c.name}: brightness dipped >40% below both endpoints`);if(c.version.endsWith('focus')||c.version==='final')if(c.limbFrames===0)throw Error(`${c.version}/${c.name}: no visible limb to validate`);}}
