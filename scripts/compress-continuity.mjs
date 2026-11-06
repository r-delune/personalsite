// Losslessly archive completed raw runs, verifying bytes before removing the
// redundant uncompressed copy. No run is replaced with a later measurement.
import{readdir,readFile,writeFile,unlink,stat}from'node:fs/promises';
import{gzipSync,gunzipSync}from'node:zlib';
import{createHash}from'node:crypto';
const root='artifacts/continuity',index=[];
const sha=b=>createHash('sha256').update(b).digest('hex');
for(const directory of await readdir(root,{withFileTypes:true})){
 if(!directory.isDirectory()||directory.name.startsWith('verified-')&&!process.argv.includes('--include-verified'))continue;
 for(const file of await readdir(`${root}/${directory.name}`)){
  if(!file.endsWith('.json')||file==='summary.json')continue;
  const path=`${root}/${directory.name}/${file}`,before=await stat(path),raw=await readFile(path);
  if(raw.length<100000)continue;
  const packed=gzipSync(raw,{level:6}),digest=sha(raw),target=`${path}.gz`;
  try{await writeFile(target,packed,{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;}
  const verified=gunzipSync(await readFile(target));if(sha(verified)!==digest)throw Error(`Archive verification failed: ${file}`);
  const after=await stat(path);if(after.size!==before.size||after.mtimeMs!==before.mtimeMs)throw Error('Capture changed during compression; original retained');
  let validJSON=true;try{JSON.parse(raw);}catch{validJSON=false;}
  index.push({run:directory.name,file,sha256:digest,bytes:raw.length,gzipBytes:packed.length,validJSON});await unlink(path);
 }
}
await writeFile(`${root}/compression-${Date.now()}.json`,JSON.stringify({method:'gzip; SHA-256 of decompressed readback verified before redundant uncompressed copy removed',files:index},null,2)+'\n');
console.log(JSON.stringify({files:index.length,rawBytes:index.reduce((n,x)=>n+x.bytes,0),gzipBytes:index.reduce((n,x)=>n+x.gzipBytes,0),invalidJSON:index.filter(x=>!x.validJSON)}));
