// A trailing median deliberately over-flags the beginning of camera travel.
// Check each candidate against neighbouring frames to distinguish a sustained
// glide from an impulse. Keep all original candidates and their image pairs.
export function classifyJumps(run) {
  const median=values=>{const sorted=values.toSorted((a,b)=>a-b);return sorted[Math.floor(sorted.length/2)]||0;};
  const rate=(f,i)=>f.diff*(1000/30)/Math.max(1,f.time-(run.frames[i-1]?.time??f.time-1000/30));
  for(const flag of run.flags) {
    const i=run.frames.findIndex(f=>f.time===flag.time);
    const neighbors=run.frames.slice(Math.max(1,i-5),i).map((f,j)=>rate(f,Math.max(1,i-5)+j))
      .concat(run.frames.slice(i+1,i+6).map((f,j)=>rate(f,i+1+j)));
    flag.localMedian=median(neighbors);
    flag.action=run.events.filter(e=>!e.meta&&e.time<=flag.time).at(-1)?.kind||'startup';
    flag.classification=flag.action==='resize'?'intended resize':rate(run.frames[i],i)>Math.max(.8,4*flag.localMedian)?'jump':'continuous motion';
    flag.reason=flag.classification==='continuous motion'?'Neighbouring frames show sustained travel; the trailing median still describes the earlier quiet scene.':flag.classification==='intended resize'?'Explicit viewport dimensions changed.':'Isolated pixel change exceeds both trailing and neighbouring motion baselines.';
  }
  return {candidateFlags:run.flags.length,jumpFlags:run.flags.filter(f=>f.classification==='jump').length,intendedResize:run.flags.filter(f=>f.classification==='intended resize').length,continuousMotion:run.flags.filter(f=>f.classification==='continuous motion').length};
}
