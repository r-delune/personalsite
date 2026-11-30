// Reports chunk ownership for optional stage bundle-size investigations.
import {mkdirSync,writeFileSync} from 'node:fs';
/** @returns {import('vite').Plugin} */
export function stageBundleReport(){
  return {
    name:'stage-bundle-report',
    generateBundle(_options,bundle){
      const chunks=Object.values(bundle).filter(chunk=>chunk.type==='chunk').map(chunk=>({
        file:chunk.fileName,bytes:Buffer.byteLength(chunk.code),
        modules:Object.entries(chunk.modules).map(([id,info])=>({id:id.replace(process.cwd()+'/', ''),bytes:info.renderedLength})).sort((a,b)=>b.bytes-a.bytes),
      }));
      mkdirSync('artifacts/plan50',{recursive:true});
      writeFileSync('artifacts/plan50/bundle-modules.json',JSON.stringify(chunks,null,2)+'\n');
    },
  };
}
