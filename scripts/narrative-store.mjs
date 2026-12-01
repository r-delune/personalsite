import {narrativeFor} from './narrative-vu.mjs';
import {readFile,mkdir,writeFile,rename,rm} from 'node:fs/promises';import {join,dirname} from 'node:path';import {randomUUID} from 'node:crypto';
import {validReveal} from '../src/components/stage/worlds.ts';
const file=root=>join(root,'.local-tracks/authoring/narrative-vu.json');
export async function readNarrative(root=process.cwd()){try{return JSON.parse(await readFile(file(root),'utf8')).tracks??{};}catch(e){if(e.code==='ENOENT')return {};throw e;}}
let queue=Promise.resolve();
export function saveNarrative(input,board,root=process.cwd()){
 const run=queue.then(async()=>{
  const row=board.rows.find(r=>r.id===input?.trackId),fail=message=>{throw Object.assign(Error(message),{status:400});};
  if(!row||Object.keys(input).some(k=>!['trackId','at','pulse','reveal','snowOnset','farGlobe'].includes(k)))fail('Choose a Vũ track and narrative setting');
  if(input.pulse!==undefined&&typeof input.pulse!=='boolean'&&input.pulse!==null)fail('Invalid pulse');
  if(input.reveal!==undefined&&input.reveal!==null&&!validReveal(input.reveal))fail('Unknown reveal');
  if(input.farGlobe!==undefined&&typeof input.farGlobe!=='boolean'&&input.farGlobe!==null)fail('Invalid far globe');
  if(input.snowOnset!==undefined&&input.snowOnset!==null&&(!Array.isArray(input.snowOnset)||input.snowOnset.length!==2||!input.snowOnset.every(Number.isFinite)||input.snowOnset[0]<0||input.snowOnset[1]<12||input.snowOnset[0]+input.snowOnset[1]>row.duration))fail('Choose a snow start and at least 12 seconds to full fall');
  const tracks=await readNarrative(root),own=tracks[row.id]??{};
  if(input.pulse!==undefined||input.reveal!==undefined){const section=row.story.sections.find(s=>Math.abs(s.start-input.at)<.001);if(!section)fail('This locator changed; reload the storyboard');
   if(input.reveal&&input.reveal!=='none'&&section.start<row.duration*.35)fail('Reveals belong to a later section');
   if(input.reveal==='fractal-inside'&&!row.majors.some(m=>m.peak&&Math.abs(m.t-section.start)<.05))fail('Fractal inside belongs to a peak');
   const key=section.start.toFixed(3);own.sections??={};const patch=own.sections[key]??{};
   for(const k of ['pulse','reveal'])if(input[k]===null)delete patch[k];else if(input[k]!==undefined)patch[k]=input[k];
   if(Object.keys(patch).length)own.sections[key]=patch;else delete own.sections[key];
  }
  for(const k of ['snowOnset','farGlobe'])if(input[k]===null)delete own[k];else if(input[k]!==undefined)own[k]=input[k];
  const defaults=narrativeFor(row,{});
  const choices=row.story.sections.map((s,i)=>own.sections?.[s.start.toFixed(3)]?.reveal??defaults.sections[i].reveal);
  if(choices.filter(r=>r!=='none').length>2)fail('Choose at most two reveal sections');
  if(own.sections&&!Object.keys(own.sections).length)delete own.sections;
  if(Object.keys(own).length)tracks[row.id]=own;else delete tracks[row.id];
  if(board.rows.reduce((n,r)=>n+narrativeFor(r,tracks[r.id]).sections.filter(s=>s.reveal==='fractal-sky').length,0)>1)fail('The album can have only one fractal sky');
  const path=file(root),temp=path+'.'+randomUUID()+'.tmp';await mkdir(dirname(path),{recursive:true});
  try{await writeFile(temp,JSON.stringify({album:'vu',tracks},null,2)+'\n',{mode:0o600});await rename(temp,path);}finally{await rm(temp,{force:true});}
  return {tracks};
 });queue=run.catch(()=>{});return run;
}
