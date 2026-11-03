// Build-only score sheet. Relative evidence keeps quiet masters expressive.
export const TEXTURES = {
  still:[.15,.05,.55,.35,.2], flowing:[.45,.25,.35,.45,.3],
  driving:[.75,.7,.15,.3,.5], bright:[.5,.35,.25,.8,.25], deep:[.35,.45,.6,.2,.45],
};
const round=n=>Math.round(n*100)/100;
const clamp=n=>Math.max(0,Math.min(1,n));
function stats(data,start,end) {
  let sum=0,sq=0,n=0,variation=0;
  for(let i=Math.floor(start*4);i<Math.min(data?.length??0,Math.ceil(end*4));i++) {
    const v=data[i]/255;sum+=v;sq+=v*v;n++;
    if(i>start*4)variation+=Math.abs(v-data[i-1]/255);
  }
  return {mean:n?sum/n:0,variance:n?Math.max(0,sq/n-(sum/n)**2):0,variation:n?variation/n:0};
}
export function scoreSections(sections,score,release,peakAt,beat=false,log=()=>{}) {
  let seed=2166136261;for(const c of String(release??'unknown'))seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
  const variation=Array.from({length:5},(_,i)=>(((seed>>>((i*5)%24))&255)/255-.5)*.2);
  const evidence=sections.map(s=>{
    const e=stats(score?.data.energy,s.start,s.end),hi=stats(score?.data.high,s.start,s.end);
    return {energy:score?e.mean:s.energy,variance:e.variance,busy:hi.variation,
      low:stats(score?.data.low,s.start,s.end).mean,high:hi.mean,mid:stats(score?.data.mid,s.start,s.end).mean};
  });
  const z=evidence.map(()=>({}));
  for(const key of ['energy','variance','busy','low','mid','high']) {
    const mean=evidence.reduce((s,e)=>s+e[key],0)/evidence.length;
    const sd=Math.sqrt(evidence.reduce((s,e)=>s+(e[key]-mean)**2,0)/evidence.length);
    evidence.forEach((e,i)=>z[i][key]=sd>1e-6?(e[key]-mean)/sd:0);
  }
  sections.forEach((s,i)=>{
    const e=evidence[i],v=z[i];
    s.character=v.energy<=-.55&&v.variance<=.2?'still':v.energy>=.25&&v.busy>=.3?'driving':
      e.high>e.low*1.15&&e.high>e.mid*1.05?'bright':e.low>e.high*1.15&&v.energy>=-.2?'deep':'flowing';
    // Texture contrast leaves the evidence-backed character intact. Nudge the
    // least confident side of a same-character boundary, then recheck all edges.
    s.texture=TEXTURES[s.character].map((v,j)=>round(clamp(v+variation[j])));
    s.act=s.start<=peakAt&&s.end>peakAt?'peak':i===0?'intro':i===sections.length-1?'outro':s.start>peakAt?'release':'rise';
    if(s.character==='driving'&&beat)s.pulse=true;
    log({start:s.start,character:s.character,z:v});
  });
  for(let i=1;i<sections.length;i++) {
    const a=sections[i-1],b=sections[i];
    if(a.character!==b.character)continue;
    // For a completely flat master, alternate glassy / laminar texture; the
    // report retains the static evidence instead of inventing musical events.
    if(Math.max(...a.texture.map((v,j)=>Math.abs(v-b.texture[j])))<.25) {
      const confidence=k=>Math.abs(z[k].energy)+Math.abs(z[k].busy);
      const weaker=confidence(i)<confidence(i-1)?b:a;
      weaker.character=weaker.character==='flowing'?'still':'flowing';
      weaker.texture=TEXTURES[weaker.character].map((v,j)=>round(clamp(v+variation[j])));
      if(weaker.character!=='driving')delete weaker.pulse;
    }
  }
  // A change to the left member can expose an earlier tie. Texture nudges are
  // stable and bounded and enforce every edge after classification.
  for(let i=1;i<sections.length;i++) {
    const a=sections[i-1],b=sections[i];
    if(a.character===b.character&&Math.max(...a.texture.map((v,j)=>Math.abs(v-b.texture[j])))<.25)
      b.texture[0]=round(a.texture[0]>.5?a.texture[0]-.3:a.texture[0]+.3);
  }
  return sections;
}
