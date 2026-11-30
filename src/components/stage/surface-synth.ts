/** Public, seed-stable soft layers. No private track data or signatures here. */
export const SURFACE_LAYERS=['nebula','feedback','warm-digital','ink','heat','cloud','growth','marble'] as const;
export const SURFACE_PARAMETERS={scale:[.5,6,2],warp:[0,1,.5],bleed:[0,.2,.04],strength:[0,1,.5]} as const;
export type SurfaceRecipe=[number,number,number,number,number,number];
export function surfaceSeed(id:string,index=0,reroll=0){let h=2166136261;for(const c of `${id}:${index}:${reroll}`)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export function surfaceRecipe(id:string,index:number,seed=surfaceSeed(id,index)):SurfaceRecipe{const n=seed>>>0;return [(n+index)%8,n%65536,.8+(n%32)/10,.25+((n>>>5)%60)/100,.02+((n>>>12)%7)/100,.38+((n>>>18)%40)/100];}
export function validSurfaceRecipe(r:unknown):r is SurfaceRecipe{return Array.isArray(r)&&r.length===6&&r.every(Number.isFinite)&&Number.isInteger(r[0])&&r[0]>=0&&r[0]<8&&Number.isInteger(r[1])&&r[1]>=0&&r[1]<=65535&&r[2]>=.5&&r[2]<=6&&r[3]>=0&&r[3]<=1&&r[4]>=0&&r[4]<=.2&&r[5]>=0&&r[5]<=1;}
export const PUBLIC_PARTICLE_STATES=[0,1,2,3,5,6] as const;
export function publicVisualCue(id:string,index:number,reroll=0){const seed=surfaceSeed(id,index,reroll);return {surface:surfaceRecipe(id,index,seed),state:PUBLIC_PARTICLE_STATES[seed%6],rain:seed%6===1?.2:0,haze:(seed>>>7)%8===3};}
