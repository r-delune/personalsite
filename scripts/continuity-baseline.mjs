// Provides continuity baseline tooling.
import{readFile}from'node:fs/promises';
import{MAX_EXCLUSIONS}from'../src/components/stage/params.ts';
import{COLOUR_HISTORY,CULL_BAND,LIFE_PHASE,LIFE_PERIOD}from'../src/components/stage/coupling.ts';
/** Resolve the saved shader's template constants; no CPU position simulation. */
export async function baselineVertex(){
 const source=await readFile('.local-tracks/continuity-baseline/scene.ts','utf8');
 const values={MAX_EXCLUSIONS,COLOUR_HISTORY,CULL_BAND,'CULL_BAND/2':CULL_BAND/2,'COLOUR_HISTORY-1':COLOUR_HISTORY-1};
 for(let i=0;i<3;i++){values[`LIFE_PHASE[${i}]`]=LIFE_PHASE[i];values[`LIFE_PERIOD[${i}]`]=LIFE_PERIOD[i];}
 function shader(name){const match=source.match(new RegExp(`const ${name} =[^\\x60]*\\x60([\\s\\S]*?)\\x60;`));if(!match)throw Error(`Missing saved ${name}`);return match[1].replace(/\$\{([^}]+)\}/g,(_,key)=>{if(!(key in values))throw Error(`Unknown shader constant ${key}`);return String(values[key]);});}
 values.COMMON=shader('COMMON');values.SURFACE_GLSL=shader('SURFACE_GLSL');return shader('POINTS_VERTEX');
}
