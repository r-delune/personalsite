/** Existing strong boundaries are immutable; the score supplies extra detail. */
export function actLabels(starts,duration){
 const counts={};return starts.map(start=>{const p=start/duration,act=p<.25?'Motif':p<.55?'Develop':p<.85?'Reveal':'Return';counts[act]=(counts[act]||0)+1;return `${act} ${counts[act]}`;});
}
export function scoreChange(score,time){
 const hz=score?.rateHz||4,data=score?.data||{},bands=['low','mid','high','energy'];
 const mean=(key,a,b)=>{const values=data[key]||[];let sum=0,n=0;for(let i=Math.max(0,Math.floor(a*hz));i<Math.min(values.length,Math.ceil(b*hz));i++){sum+=values[i];n++;}return sum/Math.max(1,n);};
 const before=bands.map(k=>mean(k,time-4,time)),after=bands.map(k=>mean(k,time,time+4));
 const sum=a=>a.slice(0,3).reduce((x,y)=>x+y,0)||1;
 return before.slice(0,3).reduce((n,v,i)=>n+Math.abs(v/sum(before)-after[i]/sum(after)),0)+Math.abs(before[3]-after[3])/255;
}
export function splitLongSections(sections,score,bpm=120,origin=0){
 const starts=sections.map(s=>({at:s.start,source:s.source||'detected'})),bar=240/(bpm||120);
 for(const section of sections){
  let left=section.start;const end=section.end;
  while(end-left>50+.001){
   const parts=Math.ceil((end-left)/50),minimum=(end-left)/parts>=30?30:16;
   const low=Math.max(left+minimum,end-50*(parts-1)),high=Math.min(left+50,end-minimum*(parts-1)),target=left+(end-left)/parts;
   const candidates=[];for(let n=Math.ceil((low-origin)/bar);origin+n*bar<=high+.0001;n++)candidates.push(origin+n*bar);
   if(!candidates.length)break;
   // Strongest internal four-second change, with deterministic target-distance ties.
   candidates.sort((a,b)=>scoreChange(score,b)-scoreChange(score,a)||Math.abs(a-target)-Math.abs(b-target)||a-b);
   left=Number(candidates[0].toFixed(6));starts.push({at:left,source:'inferred-split'});
  }
 }
 return starts.sort((a,b)=>a.at-b.at);
}
/** @param {any} saved */
export function planSections(sections,score,bpm,majors=[],saved=null){
 const duration=sections.at(-1).end;
 const locatorDigest=JSON.stringify(majors.map(m=>[m.t,m.name]));
 if(!majors.length&&saved?.manualEdited&&saved.locatorDigest===locatorDigest)return structuredClone(saved);
 // Locators are authoritative. Keep deliberate manual additions, never
 // resurrect automatic subdivisions from a saved locator-backed plan.
 const manual=(saved?.starts||[]).filter(s=>s.source==='manual'&&s.at>0&&s.at<duration);
 const basis=majors.length?[0,...majors.map(m=>m.t).filter(t=>t>0&&t<duration),...manual.map(s=>s.at)]:saved?.starts?.map(s=>s.at)||sections.map(s=>s.start);
 const clean=[...new Set(basis)].sort((a,b)=>a-b);
 const spans=clean.map((start,i)=>({start,end:clean[i+1]??duration,source:majors.some(m=>Math.abs(m.t-start)<.01)?'locators':manual.some(s=>s.at===start)?'manual':majors.length?'locators':saved?.starts.find(s=>Math.abs(s.at-start)<.01)?.source||'detected'}));
 const split=majors.length?spans.map(s=>({at:s.start,source:s.source})):splitLongSections(spans,score,bpm);
 const warnings=majors.length?spans.filter(s=>s.end-s.start>90).map(s=>`Locator section ${s.start.toFixed(3)}–${s.end.toFixed(3)} exceeds 90 s; no automatic split added.`):[];
 const labels=actLabels(split.map(s=>s.at),duration);
 return {version:1,locatorDigest,...(saved?.manualEdited?{manualEdited:true}:{}),warnings,starts:split.map((s,i)=>{const major=majors.find(m=>Math.abs(m.t-s.at)<.01),previous=saved?.starts.find(p=>Math.abs(p.at-s.at)<.01);return {...s,label:major?.name||previous?.label||labels[i],note:major?.name||previous?.note||''};})};
}
export function editSectionPlan(plan,{action,time=0,index=0},duration,bpm=120){
 const next=structuredClone(plan);next.manualEdited=true;const bar=240/(bpm||120);
 if(action==='split'){
  const at=Number((Math.round(time/bar)*bar).toFixed(6)),i=next.starts.findLastIndex(s=>s.at<at);
  if(i<0||at-next.starts[i].at<16||(next.starts[i+1]?.at??duration)-at<16)throw Error('A split must leave at least 16 seconds on both sides.');
  next.starts.splice(i+1,0,{at,source:'manual',label:'',note:''});
 }else if(action==='merge'){
  if(!Number.isInteger(index)||index<1||index>=next.starts.length)throw Error('Choose a section after the first.');
  if(next.starts[index].source==='locators')throw Error('Locator boundaries belong to Ableton.');
  next.starts.splice(index,1);
 }else throw Error('Unknown section edit.');
 const names=actLabels(next.starts.map(s=>s.at),duration);next.starts.forEach((s,i)=>{if(!s.label)s.label=names[i];});return next;
}
