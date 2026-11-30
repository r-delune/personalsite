// Provides storyboard journey tooling.
import { deflateSync } from 'node:zlib';
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{const x=clamp(n);return x*x*(3-2*x);};
/** The build owns the 1 Hz array. Lossless deflate of quantised bytes keeps a
 * 70-minute score under the same 6 KiB budget as a short song. */
export const packJourney=values=>deflateSync(Uint8Array.from(values,v=>Math.round(clamp(v)*63))).toString('base64');
export function smoothEnergy(score,duration,offset=0) {
  const count=Math.ceil(duration)+1, seconds=new Float64Array(count);
  for(let s=0;s<count;s++) {
    const data=score?.data?.energy;
    const a=Math.floor((offset+s)*4),b=Math.min(data?.length??0,a+4);
    let sum=0;for(let i=a;i<b;i++)sum+=data[i]/255;
    seconds[s]=b>a?sum/(b-a):score?(seconds[s-1]??0):.5;
  }
  const prefix=new Float64Array(count+1);
  seconds.forEach((v,i)=>prefix[i+1]=prefix[i]+v);
  return Array.from(seconds,(_,s)=>{
    const a=Math.max(0,s-10),b=Math.min(count,s+10);
    return (prefix[b]-prefix[a])/(b-a);
  });
}
export function makeJourney(score,duration,sections,peakOverride) {
  const energy=smoothEnergy(score,duration);
  const finalStart=sections.at(-1)?.start ?? duration*.8;
  // Reserve the last section for resolution. A two-section item can have a
  // long final section, so retain room for a climax after the first third.
  const endBuild=Math.max(duration*.4,Math.min(duration*.9,finalStart));
  const candidates=sections.filter(s=>s.end>duration/3);
  const mean=s=>{
    const a=Math.max(Math.ceil(duration/3),Math.ceil(s.start)),b=Math.min(Math.ceil(duration),Math.ceil(s.end));
    let sum=0;for(let i=a;i<b;i++)sum+=energy[i]??0;
    return b>a?sum/(b-a):-1;
  };
  const best=candidates.slice().sort((a,b)=>mean(b)-mean(a))[0];
  let peakAt=Math.round(Math.min(endBuild-1,duration*.7));
  if(score&&best) {
    const a=Math.max(Math.ceil(duration/3),Math.ceil(best.start)),b=Math.min(Math.floor(duration)-1,Math.floor(best.end));
    peakAt=a;
    // If the final section wins, its arrival is the climax and its full
    // length can still resolve. Other winning sections use their high point.
    if(best.start!==finalStart)for(let i=a;i<=b;i++)if(energy[i]>energy[peakAt])peakAt=i;
  }
  peakAt=Math.max(1,Math.min(Math.floor(duration)-1,peakAt));
  if(Number.isFinite(peakOverride))peakAt=peakOverride;
  const resolveAt=Math.max(finalStart,peakAt);
  const lo=Math.min(...energy),hi=Math.max(...energy),span=Math.max(.001,hi-lo);
  let level=0, high=energy[0], dropSeconds=0;
  const values=energy.map((e,s)=>{
    const normal=clamp((e-lo)/span),progress=clamp(s/Math.max(.001,peakAt));
    high=Math.max(high,e);
    dropSeconds=e<high*.7?dropSeconds+1:0;
    const target=.8*progress+.2*normal*progress;
    if(dropSeconds>=15)level=Math.min(level,.12+.5*normal);
    else level=Math.max(level,Math.min(target,level+.04));
    // A long, smooth approach ensures the peak is a state, not a spike.
    if(s<=peakAt&&s>=peakAt-12)level=Math.max(level,smooth((s-(peakAt-12))/12));
    if(s===peakAt)level=1;
    const resolution=s>resolveAt?1-smooth((s-resolveAt)/Math.max(1,duration-resolveAt)):1;
    return clamp(level*resolution);
  });
  values[0]=0;values[values.length-1]=0;
  if(Number.isFinite(peakOverride)) {
    values[Math.floor(peakAt)]=1;values[Math.ceil(peakAt)]=1;
  }
  return {values,peakAt,resolveAt};
}
