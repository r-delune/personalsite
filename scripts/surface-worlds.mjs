// Provides surface worlds tooling.
import {toLab,deltaE,companions} from '../src/components/stage/surface-colour.ts';
// Offline evidence only. Never write scores/z-values into the compact storyboard.
export const WORLD_NAMES=['none','complement','amber','earth'];
const round=n=>Math.round(n*100)/100;
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h;};
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const percentile=(a,p)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))]??0;
export const validSurface=x=>Array.isArray(x)&&x.length===5&&x.every(Number.isFinite)&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<=3&&x[1]>=0&&x[1]<=1&&x.slice(2).every(v=>v>=0)&&x[2]<=10&&x[4]<=10;
export const validSurfaceOverrides=x=>x===undefined||x==='auto'||x==='off'||(x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.entries(x).every(([k,v])=>/^\d+$/.test(k)&&(v==='auto'||v==='off'||validSurface(v))));
/**
 * @param {any} story
 * @param {any} score
 * @param {string} slug
 * @param {any} [overrides]
 * @param {any} [saved]
 * @param {(entry:any)=>void} [log]
 */
export function selectWorlds(story,score,slug,overrides='auto',saved,log=()=>{}) {
 if(!validSurfaceOverrides(overrides)||!validSurfaceOverrides(saved))throw new Error(`Invalid surface overrides: ${slug}`);
 const sections=story.sections,duration=sections.at(-1).end;
 const sample=(band,s)=>{const a=score?.data?.[band];return a?mean(a.slice(Math.floor(s.start*4),Math.ceil(s.end*4)))/255:band==='energy'?s.energy:0;};
 const e=sections.map(s=>sample('energy',s)),balance=sections.map(s=>sample('high',s)-sample('low',s));
 const avg=mean(balance),sd=Math.sqrt(mean(balance.map(v=>(v-avg)**2))),z=balance.map(v=>sd>.0001?(v-avg)/sd:0);
 const lo=percentile(e,.4),hi=percentile(e,.6),range=Math.max(...e)-Math.min(...e);
 const firstRise=sections.find(s=>s.act==='rise')?.start??Infinity;
 const evidence=sections.map((s,i)=>{
  const previous=sections[i-1],fall=i?e[i-1]-e[i]:0;
  const down=story.hits?.find(h=>Math.abs(h[0]-s.start)<.5&&h[2]<0);
  const breakdown=story.markers?.find(m=>m.moment==='breakdown'&&(m.confidence??0)>=.5&&m.at>=s.start&&m.at<=s.start+4);
  const quiet=i>0&&range>=.12&&fall>=.06&&e[i]<lo&&e[i-1]>hi;
  const isBreak=quiet||!!(down&&down[1]*down[3]>=.35)||!!breakdown;
  const dz=i?Math.abs(z[i]-z[i-1]):0;
  const paletteDistance=previous?.palette&&s.palette?Math.max(...s.palette.map((c,j)=>deltaE(toLab(c),toLab(previous.palette[j]))/100)):0;
  const register=i>0&&s.character!==previous.character&&((dz>=1&&Math.abs(balance[i]-balance[i-1])>=.08)||paletteDistance>=.2);
  const score=Number(quiet)+Number(!!down&&down[1]*down[3]>=.35)+Number(!!breakdown)+Number(register)+Math.min(1,Math.max(0,fall)/.25);
  const earth=(isBreak||register)&&score>=1.6&&s.start>=duration/2&&s.act!=='outro'&&s.end-s.start>=30&&Math.abs(s.start-(story.peakAt??-Infinity))>=8;
  return {section:i,break:isBreak,register,z:round(z[i]),deltaZ:round(dz),paletteDistance:round(paletteDistance),score:round(score),earth,tie:hash(`${slug}:${i}`)};
 });
 const override=(i)=>{const get=x=>typeof x==='object'&&x!==null?x[i]:x;return get(saved)??get(overrides)??'auto';};
 const eligible=i=>!story.mood||!!story.chapterStarts?.some(t=>Math.abs(t-sections[i].start)<.01);
 let earthBest=evidence.filter(x=>x.earth&&override(x.section)==='auto'&&eligible(x.section)).sort((a,b)=>b.score-a.score||a.tie-b.tie)[0]?.section;
 let covered=0,earthUsed=false;const chosen=[];
 // Reserve authored passages before considering automatic choices.
 const authored=sections.map((s,i)=>override(i)).map((v,i)=>({v,i})).filter(({v})=>Array.isArray(v));
 for(const {v,i} of authored){if(v[0]&&(!eligible(i)||v[2]+v[3]+v[4]>sections[i].end-sections[i].start+v[2]+.01))throw new Error(`Invalid world span ${slug}:${i}`);if(v[0])covered+=v[2]+v[3]+v[4];}
 if(covered>duration*.35+.01)throw new Error(`Authored worlds exceed 35%: ${slug}`);
 if(authored.some(({v})=>v[0]===3))earthBest=undefined;
 const earthReserve=earthBest===undefined?0:Math.min(sections[earthBest].end-sections[earthBest].start+2,duration*.35-covered);
 for(let i=0;i<sections.length;i++) {
  const s=sections[i],v=override(i),ev=evidence[i];delete s.surface;
  let surface,source='auto';
  if(Array.isArray(v)){surface=v;source=saved&&typeof saved==='object'&&saved[i]!==undefined?'saved':'authored';}
  else if(v!=='off'&&eligible(i)&&i>0){
   let code=i===earthBest&&!earthUsed?3:ev.break&&s.start>=firstRise?2:ev.register?1:0;
   if(story.mood==='warm-grain'&&ev.break&&s.start>=firstRise&&code!==3)code=2;
   if(story.mood==='pulse'&&ev.register&&code!==3)code=1;
   if(Array.isArray(override(i+1))&&override(i+1)[0]===code)code=0;
   if(chosen.at(-1)?.section===i-1&&chosen.at(-1).surface[0]===code)code=0;
   if(code===1&&!companions(story.palette).some(Boolean))code=0;
   const span=Math.min(s.end-s.start,duration*.35-covered-2-(earthBest!==undefined&&i<earthBest?earthReserve:0));
   if(code&&span>=8){surface=[code,round(Math.min(.65,.35+ev.score*.1)),2,round(Math.max(0,span-3)),3];covered+=span+2;}
  }
  if(surface?.[0]){if(surface[0]===3){if(earthUsed)throw new Error(`Earth occurs twice: ${slug}`);earthUsed=true;}// Authored repeats may become adjacent when inferred boundaries are removed.
  // Keep both locator-bound looks; report the repetition rather than losing cards.
  s.surface=surface.map(round);chosen.push({section:i,surface:s.surface,source,evidence:ev});}
  log({slug,...ev,source:surface?.[0]?source:'none',world:WORLD_NAMES[surface?.[0]??0]});
 }
 return {slug,worlds:chosen,share:round(covered/duration),thresholds:{energyRange:.12,fall:.06,down:.35,breakdownConfidence:.5,registerZ:1,registerFloor:.08,earthScore:1.6,maxShare:.35},flags:chosen.flatMap((w,i)=>{const t=sections[w.section].start;return [...(Math.abs(t-(story.peakAt??-Infinity))<8?[`section ${w.section}: within 8s of peak`]:[]),...(chosen[i-1]?.section===w.section-1&&chosen[i-1].surface[0]===w.surface[0]?[`section ${w.section}: preserved consecutive authored world`]:[])];})};
}
