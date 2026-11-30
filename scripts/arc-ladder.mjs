// Provides arc ladder tooling.
import {inferMinors} from './infer-minors.mjs';
import {parseLocators,validateStructure} from './locators.mjs';
export function resolveStructure(item,options) {
  if(options.cues)return null;
  if(options.authoring?.structure)return validateStructure(options.authoring.structure,item.duration).structure;
  if(options.authoring?.anchors){const p=parseLocators(options.authoring.anchors,item.duration);if(p.errors.length)throw Error(p.errors.join('; '));if(p.structure)return p.structure;}
  return item.structure?validateStructure(item.structure,item.duration).structure:null;
}
function rungFor(shape,i,peak,n) {
  if(i===peak)return 5;
  if(shape==='plateau')return i===0?1:3;
  if(shape==='fade')return Math.max(1,Math.round(4-3*i/Math.max(1,n-1)));
  if(i>peak)return Math.max(1,5-2*(i-peak));
  if(shape==='slow-build')return Math.min(4,1+Math.round(4*i/Math.max(1,peak)));
  if(shape==='two-peak'){
    const first=Math.floor(peak/2);return i<=first?Math.min(4,1+Math.round(3*i/Math.max(1,first))):Math.min(4,2+Math.round(2*(i-first-1)/Math.max(1,peak-first-1)));
  }
  return Math.max(1,5-(peak-i));
}
function curves(score,duration) {
  if(!score)return {};
  const count=Math.min(96,Math.max(2,Math.ceil(duration/2))),step=duration/(count-1),data=score.data;
  const ratios=data.high.map((h,i)=>h/Math.max(1,h+data.low[i]+data.mid[i]));
  const normal=values=>{const lo=Math.min(...values),hi=Math.max(...values);return values.map(v=>hi>lo?(v-lo)/(hi-lo):.5);};
  const energy=normal(data.energy),temperature=normal(ratios),out=[[],[]];let e=energy[0],temp=temperature[0],next=0;
  for(let i=0;i<data.energy.length;i++){
    e+=(energy[i]-e)*(1-Math.exp(-.25/(energy[i]>e?.5:3)));temp+=(temperature[i]-temp)*(1-Math.exp(-.25/2));
    if(i/4>=next*step&&next<count){out[0].push(Math.round(e*15).toString(16));out[1].push(Math.round(temp*15).toString(16));next++;}
  }
  for(const series of out)while(series.length<count)series.push(series.at(-1)??'8');
  return {energy:out[0].join(''),temperature:out[1].join('')};
}
export function applyArcLadder(story,score,structure,source='inferred', albumTrack = null) {
  const sections=story.sections,duration=sections.at(-1).end,peak=structure?.peak??story.peakAt??duration*.7;
  const peakIndex=Math.max(0,sections.findIndex(s=>peak>=s.start&&peak<s.end)),shape=structure?.arc??(albumTrack?.arc==='locators'?null:albumTrack?.arc)??'rise-fall';
  sections.forEach((s,i)=>{const major=structure?.majors.find(m=>Math.abs(m.t-s.start)<.001);s.rung=major?.break?1:major?.intensity??rungFor(shape,i,peakIndex,sections.length);if(major?.break)s.break=true;if(i===peakIndex){s.rung=5;delete s.break;}});
  // With enough unforced sections reserve a quiet opening and a middle rung.
  if(sections.length>=3&&new Set(sections.map(s=>s.rung)).size<3){
    for(const value of [1,3]){const candidate=sections.find((s,i)=>i!==peakIndex&&!s.break&&!structure?.majors.some(m=>m.t===s.start&&m.intensity!==undefined)&&sections.filter(x=>x.rung===s.rung).length>1);if(candidate)candidate.rung=value;}
  }
  const beat=story.bpm?60/story.bpm:0,origin=story.beatStartAtSec??0,minors=[];
  for(const m of structure?.minors??[]){const t=beat?Math.max(0,origin+Math.round((m.t-origin)/beat)*beat):m.t;
    if(t>=duration||sections.some(s=>Math.abs(s.start-m.t)<2||Math.abs(s.start-t)<2)||t-(minors.at(-1)??-Infinity)<4)continue;minors.push(Math.round(t*1000)/1000);}
  if (albumTrack) {
    sections.forEach((section, i) => {
      const major = structure?.majors.find(marker => Math.abs(marker.t - section.start) < .001);
      if (i === peakIndex) {
        section.rung = albumTrack.peak === 'full' ? 5 : albumTrack.peak === 'soft' ? 4 : Math.min(section.rung, albumTrack.cap);
      } else if (major?.intensity === undefined) section.rung = Math.min(section.rung, albumTrack.cap);
    });
    story.signature = albumTrack.peak === 'none' ? 'none' : structure?.sig ?? albumTrack.sig;
    story.signatureStrength = albumTrack.peak === 'soft' ? .5 : 1;
  }
  story.peakAt=peak;
  if(!albumTrack&&structure?.sig!=null)story.signature=structure.sig;
  story.arc={source,shape,peak,minors,...(structure?.sig!=null||albumTrack?{signatureOverride:true}:{}),...(structure?.peak==null?{peakInferred:true}:{}),...curves(score,duration)};
  const inferred=source==='reviewed'?[]:inferMinors(story,score);
  if(inferred.length){story.arc.minors=[...story.arc.minors,...inferred].sort((a,b)=>a-b);story.arc.minorSources=inferred.map(at=>({at,source:'inferred'}));}
  return story;
}
/** @param {any} story @param {{cap: number}|null} [albumTrack] */
export function arcWarnings(story, albumTrack = null) {
  const a=story.arc,w=[];if(!a)return ['No ladder'];
  if(albumTrack && story.sections.some(section => (section.start > a.peak || section.end <= a.peak) && section.rung > albumTrack.cap))
    w.push('Authored section intensity exceeds the album track cap');
  if(a.peakInferred||a.source==='inferred')w.push('No authored PEAK; inferred from score');
  if(a.peak<story.sections.at(-1).end*.2)w.push('Peak in first 20%');
  if(new Set(story.sections.map(s=>s.rung)).size===1)w.push('All sections same rung');
  if(story.sections.length<3)w.push('Fewer than 3 sections: 3 distinct rungs impossible');
  if(story.sections.some((s,i)=>s.break&&!story.sections.slice(0,i).some(x=>x.rung>1)))w.push('Break before first rise');
  if(story.sections.length>=3&&new Set(story.sections.map(s=>s.rung)).size<3)w.push('Authored constraints permit fewer than 3 distinct rungs');return w;
}
