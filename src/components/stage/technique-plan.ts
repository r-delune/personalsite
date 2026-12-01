import {TECHNIQUES,TECHNIQUE_STATUSES,techniqueByCode,defaultTechniquePolicy,type TechniqueChoice} from './techniques.ts';
export type TechniqueMoment=[number,number,number]; // stable code, start, end
export interface TechniqueScore {techniquePlan?:TechniqueMoment[];techniqueOn?:number[];techniqueOff?:number[]}
const hash=(id:string)=>{let n=2166136261;for(const c of id)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
const round=(n:number)=>Math.round(n*1000)/1000;
/** Policy affects new automatic scheduling. Explicit authored selections and Solo bypass it. */
export function planTechniques(id:string,duration:number,sections:readonly {start:number;end:number;act?:string;break?:boolean}[],overrides:Record<string,TechniqueChoice>={},improv=false,world?:import('./worlds.ts').World):TechniqueScore{
 const policy={...defaultTechniquePolicy(),...overrides},eligible=TECHNIQUES.filter(t=>{const p=policy[t.id];return (!improv||p.improv)&&['on','moment','peak'].includes(p.status);});
 const techniqueOn=eligible.filter(t=>t.id==='sky-glints'||world==='rain'&&t.id==='weather-rain'||world==='snow'&&t.id==='weather-snow').map(t=>t.code);
 const techniqueOff=TECHNIQUES.filter(t=>policy[t.id].status==='off').map(t=>t.code);
 const plan:TechniqueMoment[]=[],used=new Map<number,number>();
 const isSky=(t:typeof TECHNIQUES[number])=>t.family==='Sky'&&t.id!=='sky-glints'||t.family==='Theme washes';
 // Slots leave an entire first third untouched and avoid the closing fade.
 if(duration>=48)for(const [slot,at] of [duration*.4,duration*.72,duration*.86].entries()){
  const length=10,start=round(at),end=round(Math.min(start+length,duration-Math.min(8,duration*.15)));if(end-start<8)continue;
  const candidates=eligible.filter(t=>slot<2?isSky(t):t.family==='Devices'||t.family==='Motion'&&t.id!=='motion-outflow').filter(t=>{
   if(t.id==='sky-mist'&&(used.get(t.code)??0)>=2)return false;
   if(used.has(t.code)&&t.id!=='sky-mist')return false;
   return policy[t.id].status!=='peak'||sections.some(s=>s.act==='peak'&&!s.break&&s.start<=start&&s.end>=end);
  });
  if(!candidates.length)continue;
  const t=candidates[hash(id+'|'+slot)%candidates.length];used.set(t.code,(used.get(t.code)??0)+1);plan.push([t.code,start,end]);
 }
 return {...(techniqueOn.length?{techniqueOn}:{}),...(techniqueOff.length?{techniqueOff}:{}),...(plan.length?{techniquePlan:plan}:{})};
}
export function techniqueMomentAmount(row:TechniqueMoment,time:number){const smooth=(n:number)=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n);};return smooth((time-row[1])/3)*smooth((row[2]-time)/3);}
export function validTechniqueScore(s:TechniqueScore,duration:number){if(!s||typeof s!=='object'||Array.isArray(s))return false;return (s.techniqueOn===undefined||Array.isArray(s.techniqueOn)&&s.techniqueOn.length<=120&&s.techniqueOn.every(c=>!!techniqueByCode(c)))&&(s.techniqueOff===undefined||Array.isArray(s.techniqueOff)&&s.techniqueOff.length<=120&&s.techniqueOff.every(c=>!!techniqueByCode(c)))&&(s.techniquePlan===undefined||Array.isArray(s.techniquePlan)&&s.techniquePlan.length<=3&&s.techniquePlan.every(r=>Array.isArray(r)&&r.length===3&&!!techniqueByCode(r[0])&&Number.isFinite(r[1])&&Number.isFinite(r[2])&&r[1]>=0&&r[2]>r[1]&&r[2]<=duration));}
export const techniqueStatusCode=(p:TechniqueChoice)=>TECHNIQUE_STATUSES.indexOf(p.status);

/** Foundation worlds are eligible one at a time, never six simultaneous drivers. */
export function improvWorlds(overrides:Record<string,TechniqueChoice>={}){
 const p={...defaultTechniquePolicy(),...overrides};return TECHNIQUES.filter(t=>t.family==='GPU worlds'&&p[t.id].improv&&['on','moment','peak'].includes(p[t.id].status)).map(t=>t.id.slice(6) as import('./worlds.ts').World);
}
