// Provides summarize continuity tooling.
import{readFile,writeFile,readdir}from'node:fs/promises';
import{gunzipSync}from'node:zlib';
import{createHash}from'node:crypto';
import{detectMotion}from'./continuity-detector.mjs';
const root='artifacts/continuity';
const baselines=[['electrocratloe10_cm26','before-final-2026-11-04T17-10-05-250Z'],['monica3','before-final-2026-11-04T17-10-14-993Z'],['synthetic','before-final-2026-11-04T17-10-21-949Z']];
const result={method:'Re-evaluate preserved pre-repair GPU positions with the final displacement detector. Held-stream cases only; earlier sweep/pause harness cases are excluded.',baseline:[],final:[],errors:[]};
for(const[slug,directory]of baselines){
 const summary=JSON.parse(await readFile(`${root}/${directory}/summary.json`,'utf8'));
 for(const scenario of summary.tracks[0].scenarios.filter(s=>s.name.startsWith('held-'))){
  let file=`${root}/${directory}/${scenario.file}`,bytes;
  try{bytes=await readFile(file);}catch(e){if(e.code!=='ENOENT')throw e;file+='.gz';bytes=gunzipSync(await readFile(file));}
  if(file.endsWith('.gz')&&bytes[0]!==123)bytes=gunzipSync(bytes);
  const raw=JSON.parse(bytes),frames=raw.frames.map(f=>{const b=Buffer.from(f.pixels,'base64');return{...f,pixels:new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)};});
  const analysis=detectMotion(frames,{height:900});result.baseline.push({slug,scenario:scenario.name,rawFile:file.slice(root.length+1),rawSHA256:createHash('sha256').update(bytes).digest('hex'),jumps:analysis.flags.length,velocityFlags:analysis.velocityFlags.length});
 }
}
for(const directory of await readdir(root))if(directory.startsWith('final-'))try{
 const summary=JSON.parse(await readFile(`${root}/${directory}/summary.json`,'utf8'));
 result.final.push({directory,errors:summary.errors,tracks:summary.tracks.map(t=>({slug:t.slug,scenarios:t.scenarios.length,jumps:t.scenarios.reduce((n,s)=>n+s.jumps,0),stalls:t.scenarios.reduce((n,s)=>n+s.stalls,0)}))});
}catch(e){result.errors.push(`${directory}: ${e.message}`);}
await writeFile(`${root}/comparison-${Date.now()}.json`,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({baselineHeldJumps:result.baseline.reduce((n,s)=>n+s.jumps,0),final:result.final},null,2));
