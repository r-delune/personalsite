// Provides storyboard review tooling.
import {DEVICE_NAMES,COLOUR_MODES} from '../src/components/stage/devices.ts';
import {cardPlacements,storyboardDigest} from './album-storyboard.mjs';
import {planProgression} from './progressions.mjs';
import {sectionBadges} from '../src/lab/storyboard-review-model.mjs';
export function reviewTracks(board,input){return board.rows.map(row=>{
 const tune=board.library.tracks.find(t=>t.id===row.id),selected=row.selected;
 const longest=Math.max(0,...(tune?.versions??[]).filter(v=>!v.missing).map(v=>v.duration??0));
 const short=!!selected.clip||selected.duration<120&&longest>selected.duration*1.5,missing=!!selected.missing||!!row.unavailable;
 const placements=cardPlacements(row.cards,row.majors,row.duration).map(p=>({...p,index:row.cards.indexOf(p.card)})),resolved=row.unavailable?{sections:row.story.sections.map(()=>({stage:1,role:'stage',cycle:0,family:'cover'})),warnings:[]}:planProgression(row,input);
 const sections=row.story.sections.map((s,i)=>{
  const major=row.majors.find(m=>Math.abs(m.t-s.start)<.011),placed=placements.find(p=>p.active&&Math.abs(p.t-s.start)<.011),look=resolved.sections[i];
  return {particles:row.particlePlan?.cues[i][0],hints:row.particlePlan?.hints[i]??[],start:s.start,end:s.end,locatorAt:major?.t??s.start,label:major?(major.label||major.name||['peak','break','beauty','drop','build','fadeout'].filter(k=>major[k]).join(' ').toUpperCase()):row.story.sections[i].label||'Opening',badges:sectionBadges(major,major?{...look,drop:!!major.drop}:look),stage:placed?.card.progression?.stage??look.stage,role:placed?.card.progression?.role??look.role,cycle:look.cycle,family:look.family,device:DEVICE_NAMES[row.deviceRows?.[i]?.[0]??0],camera:['far','mid','close','tiny','closeup'][row.deviceRows?.[i]?.[2]??0],colourMode:COLOUR_MODES[row.deviceRows?.[i]?.[4]??0],cardIndex:placed?.index??null};
 });
 return {techniqueRows:row.techniques,narrative:row.narrative,id:row.id,title:row.title,duration:row.duration,bpm:row.inspectionBpm??row.story?.bpm??null,short,missing,revision:storyboardDigest(row.doc),settings:input.tracks[row.id],sections,locators:row.majors,minors:row.structure?.minors??[],cards:row.cards,orphans:placements.filter(p=>!p.active).map(p=>({index:p.index,t:p.t,card:p.card})),warnings:[...row.locatorReport.warnings,...(row.locatorReport.endMarkers??[]).map(m=>`End marker: ${m.name} at ${m.t.toFixed(2)}s (ignored as a section)`),...resolved.warnings],album:row.albumArc,project:row.project,media:{id:selected.localId,kind:'track',title:row.title,artist:'Roam',src:`/__local-tracks/audio/${selected.localId.slice(6)}`,duration:row.duration,experience:'audiovisual',href:'/lab/storyboard?album=vu',album:'Vũ',albums:[{title:'Vũ',artist:'Roam',experience:'audiovisual',href:'/lab/storyboard?album=vu',artwork:'/artwork/optimized/vu.webp',trackIds:board.rows.filter(r=>!r.unavailable&&!r.selected.missing).map(r=>r.selected.localId)}],artwork:'/artwork/optimized/vu.webp',scoreUrl:`/__local-tracks/data/${selected.localId.slice(6)}/score.json`,storyboardUrl:`/__lab/weather-workbench?id=${encodeURIComponent(row.id)}&story=1`}};
 });}
