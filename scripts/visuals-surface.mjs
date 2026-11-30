// Provides visuals surface tooling.
import {prepareSignature} from '../src/components/stage/signatures.ts';
import {prepareDirector} from '../src/components/stage/director.ts';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {makeStoryboard,paletteFromArt} from './build-storyboards.mjs';
const read=f=>JSON.parse(readFileSync(f,'utf8'));
const optional=f=>{try{return read(f);}catch{return null;}};
const items=[...read('src/fixtures/playable-tracks.json'),...read('src/fixtures/mixes.json').map(m=>({...m,artwork:m.cover,scoreUrl:m.score}))];
const summaries=[];
for(const item of items){if(!(item.duration>0))continue;const key=item.id.replace(/[^a-zA-Z0-9_-]/g,'-');const score=item.scoreUrl?.startsWith('/data/')?optional('public'+item.scoreUrl):null;
 const palette=await paletteFromArt('public'+item.artwork);let summary;
 const story=makeStoryboard(item,score,palette,{cues:optional(`public/data/cues/${key}.json`),layers:optional(`public/data/layers/${key}.json`),surfaceSummary:x=>{summary=x;},surfaceLog:process.argv.includes('--evidence')?x=>console.log(JSON.stringify(x)):undefined});
 const plan=prepareDirector(story),signature=prepareSignature(story);
 summary.flags=[];
 for(const w of summary.worlds){
  w.runtime=plan.worlds.find(p=>p.section===w.section);
  if(!w.runtime)continue;
  if(Math.abs(w.runtime.at-(story.peakAt??-Infinity))<8)summary.flags.push(`section ${w.section}: landing within 8s of peak`);
  if(signature?.kind==='storm'&&w.runtime.start<signature.at+8&&w.runtime.end>signature.at-signature.lead)summary.flags.push(`section ${w.section}: held through storm (dimmed 30%)`);
 }
 summary.share=Math.round(plan.worlds.reduce((n,w)=>n+w.end-w.start,0)/item.duration*100)/100;
 summary.id=item.id;summary.title=item.title;summary.bytes=Buffer.byteLength(JSON.stringify(story))+1;
 summaries.push(summary);
 console.log(`${item.title}: ${summary.worlds.map(w=>`${['none','complement','amber','earth'][w.surface[0]]} s${w.section} ${w.source} score=${w.evidence.score}`).join('; ')||'base glow only'} | ${(summary.share*100).toFixed(1)}% | ${summary.bytes} bytes${summary.flags.length?' | '+summary.flags.join('; '):''}`);
}
mkdirSync('artifacts/surface-moments',{recursive:true});writeFileSync('artifacts/surface-moments/worlds.json',JSON.stringify(summaries,null,2)+'\n');
