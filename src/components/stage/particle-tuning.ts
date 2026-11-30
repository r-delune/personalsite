export const PARTICLE_TUNING_RANGES={density:[.2,2.5],size:[.4,3],spread:[0,1],flowSpeed:[0,3],curlScale:[.2,5]} as const;
export const PARTICLE_TUNING_DEFAULTS={density:1,size:1,spread:.6,flowSpeed:1,curlScale:1};
export type ParticleTuning=Partial<typeof PARTICLE_TUNING_DEFAULTS>&{ramp?:[string,string,string]};
export function validParticleTuning(value:unknown):value is ParticleTuning{
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  return Object.entries(value).every(([key,v])=>{
    if(key==='ramp')return Array.isArray(v)&&v.length===3&&v.every(c=>typeof c==='string'&&/^#[a-f\d]{6}$/i.test(c));
    const range=PARTICLE_TUNING_RANGES[key as keyof typeof PARTICLE_TUNING_RANGES];
    return !!range&&typeof v==='number'&&Number.isFinite(v)&&v>=range[0]&&v<=range[1];
  });
}
