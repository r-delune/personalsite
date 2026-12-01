import {readFile,mkdir,writeFile,rename,rm} from 'node:fs/promises';import {join,dirname} from 'node:path';import {randomUUID} from 'node:crypto';
import {TECHNIQUE_STATUSES,techniqueById,defaultTechniquePolicy} from '../src/components/stage/techniques.ts';
const path=(root,name)=>join(root,'.local-tracks/authoring',name+'.json');
async function read(root,name,fallback){try{return JSON.parse(await readFile(path(root,name),'utf8'));}catch(e){if(e.code==='ENOENT')return fallback;throw e;}}
async function atomic(root,name,data){const f=path(root,name),tmp=f+'.'+randomUUID()+'.tmp';await mkdir(dirname(f),{recursive:true});try{await writeFile(tmp,JSON.stringify(data,null,2)+'\n',{mode:0o600});await rename(tmp,f);}finally{await rm(tmp,{force:true});}}
export async function readTechniques(root=process.cwd()){const overrides=await read(root,'technique-status',{}),selections=await read(root,'techniques-vu',{tracks:{}});return {policy:{...defaultTechniquePolicy(),...overrides},tracks:selections.tracks??{}};}
export function techniqueRows(row,tracks){return row.story.sections.flatMap((s,i)=>{const ids=tracks[row.id]?.[s.start.toFixed(3)];return ids?.length?[[i,ids.map(id=>techniqueById(id)?.code).filter(Number.isInteger)]]:[];});}
let queue=Promise.resolve();
export function saveTechniques(input,board,root=process.cwd()){
 const run=queue.then(async()=>{
  const fail=m=>{throw Object.assign(Error(m),{status:400});},data=await readTechniques(root);
  if(input?.op==='policy'){
   if(Object.keys(input).some(k=>!['op','id','status','improv'].includes(k))||!techniqueById(input.id)||!TECHNIQUE_STATUSES.includes(input.status)||typeof input.improv!=='boolean')fail('Choose a known technique and status');
   const own=await read(root,'technique-status',{});own[input.id]={status:input.status,improv:input.improv};
   if(board){const {planTechniques}=await import('../src/components/stage/technique-plan.ts'),{privateWeatherStory}=await import('./weather-workbench.mjs');for(const row of board.rows)if(Buffer.byteLength(JSON.stringify(privateWeatherStory({...row,techniques:techniqueRows(row,data.tracks),techniqueScore:planTechniques(row.id,row.duration,row.story.sections,{...data.policy,...own},false,row.worldKind?.world)})))>8192)fail('This status choice exceeds the 8 KiB story budget');}
   await atomic(root,'technique-status',own);
   if(root===process.cwd()){const {buildImprovs}=await import('./build-improvs.mjs');await buildImprovs(root);}
  }else if(input?.op==='section'){
   const row=board?.rows.find(r=>r.id===input.trackId),section=row?.story.sections.find(s=>Math.abs(s.start-input.at)<.001);
   if(Object.keys(input).some(k=>!['op','trackId','at','ids'].includes(k))||!section||!Array.isArray(input.ids)||input.ids.length>12||new Set(input.ids).size!==input.ids.length||input.ids.some(id=>!techniqueById(id)))fail('Choose up to 12 known techniques at a current locator');
   const choices=input.ids.map(techniqueById);for(const family of ['Sky','Faces','GPU worlds','Surface layers','Reveals'])if(choices.filter(t=>t.family===family&&t.id!=='sky-glints').length>1)fail('Choose one '+family.toLowerCase()+' technique per section');
   const own=data.tracks[row.id]??{};if(input.ids.length)own[section.start.toFixed(3)]=input.ids;else delete own[section.start.toFixed(3)];data.tracks[row.id]=own;
   const worlds=new Set(Object.values(own).flat().filter(id=>id.startsWith('world-')));if(worlds.size>1)fail('Keep one GPU world per track');
   const effective=r=>r.story.sections.map((s,i)=>Object.values(data.tracks[r.id]?.[s.start.toFixed(3)]??[]).find(id=>id.startsWith('reveal-'))?.slice(7)??r.narrative?.sections[i]?.reveal??'none');
   const reveals=effective(row);if(reveals.filter(r=>r!=='none').length>2)fail('Choose at most two reveal sections. Clear an automatic narrative reveal first');
   if(choices.some(t=>t.family==='Reveals')){
    if(section.start<row.duration*.35)fail('Reveals belong to a later section');
    if(choices.some(t=>t.id==='reveal-fractal-inside')&&!row.majors.some(m=>m.peak&&Math.abs(m.t-section.start)<.05))fail('Fractal inside belongs to a peak');
   }
   if(board.rows.reduce((n,r)=>n+effective(r).filter(x=>x==='fractal-sky').length,0)>1)fail('The album can have only one fractal sky');
   const rows=techniqueRows(row,data.tracks),{privateWeatherStory}=await import('./weather-workbench.mjs');
   if(Buffer.byteLength(JSON.stringify(privateWeatherStory({...row,techniques:rows})))>8192)fail('This selection exceeds the 8 KiB story budget');
   await atomic(root,'techniques-vu',{album:'vu',tracks:data.tracks});
  }else fail('Unknown technique operation');
  return readTechniques(root);
 });queue=run.catch(()=>{});return run;
}
