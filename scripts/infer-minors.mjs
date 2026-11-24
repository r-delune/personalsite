/** Four-second spectral-balance changes, committed to bars. Never edits an
 * authored minor or a section with an owned look. No change => no invented cue. */
export function inferMinors(story,score){
 const rate=score?.rateHz,data=score?.data;if(!rate||!data?.low||!data?.mid||!data?.high||!story.arc)return [];
 const existing=story.arc.minors,chosen=[],bar=story.bpm?240/story.bpm:0,origin=story.beatStartAtSec??0;
 if(!bar)return [];
 const balance=(at)=>{const totals=[0,0,0];let n=0;for(let i=Math.max(0,Math.floor((at-2)*rate));i<Math.min(data.low.length,Math.ceil((at+2)*rate));i++){totals[0]+=data.low[i];totals[1]+=data.mid[i];totals[2]+=data.high[i];n++;}const sum=totals.reduce((a,b)=>a+b,0);return sum>0&&n?totals.map(v=>v/sum):[0,0,0];};
 for(const section of story.sections){
  if(section.end-section.start<=12||existing.some(t=>t>=section.start&&t<section.end))continue;
  const candidates=[];
  for(let at=section.start+6;at<section.end-4;at+=1){const a=balance(at-2),b=balance(at+2),strength=a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0);if(strength>=.12)candidates.push({at:origin+Math.round((at-origin)/bar)*bar,strength});}
  candidates.sort((a,b)=>b.strength-a.strength);
  for(const {at} of candidates){if(chosen.length>=12)break;if(at<section.start+4||at>section.end-4||[...existing,...chosen].some(t=>Math.abs(t-at)<8))continue;chosen.push(at);}
 }
 return chosen.sort((a,b)=>a-b);
}
