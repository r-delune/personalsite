/** Continuous rain is distinct from the short peak signature and lab streaks. */
export interface ParticleRain {amount:number;wind:number;arrive:boolean}
export function validParticleRain(value:unknown):value is ParticleRain {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const v=value as ParticleRain;
  return Object.keys(v).every(k=>['amount','wind','arrive'].includes(k))&&
    [v.amount,v.wind].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1)&&typeof v.arrive==='boolean';
}
