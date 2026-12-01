// Default numeric choreography from current locator words. Never persists notes or world choices.
import {validReveal} from '../src/components/stage/worlds.ts';
export function narrativeFor(row,own={}){
 const cloud=row.title.trim().toLowerCase()==='cloud again',sections=row.story.sections,world=row.worldKind?.world;
 const pulseStart=cloud?row.majors.find(m=>m.build||/drums enter|pulse/i.test(m.label??m.name??''))?.t:undefined;
 const legal=sections.map((s,i)=>({s,i,m:row.majors.find(m=>Math.abs(m.t-s.start)<.05)})).filter(({s,m})=>s.start>=row.duration*.35&&(!row.worldKind?.reveal?.startsWith('fractal')||m?.peak));
 let at=cloud?legal.find(x=>x.m?.beauty):legal.find(x=>x.m?.beauty||x.m?.peak);
 const veins=row.worldKind?.reveal?.startsWith('veins')?(row.cards??[]).find(c=>/veins.*grow/i.test(c.note??'')):undefined;
 if(veins)at=legal.find(x=>Math.abs(x.s.start-veins.anchor?.fallbackT)<.05)??at;
 at??=legal.at(-1);
 let used=0;
 const mapped=sections.map((s,i)=>{
  const marker=row.majors.find(m=>Math.abs(m.t-s.start)<.05),patch=own.sections?.[s.start.toFixed(3)]??{};
  const still=cloud&&!!marker?.shift,quiet=!!s.break||!!marker?.break||still;
  const pulse=typeof patch.pulse==='boolean'?patch.pulse:cloud&&pulseStart!==undefined&&s.start>=pulseStart&&!quiet&&!marker?.fadeout;
  let reveal=validReveal(patch.reveal)?patch.reveal:at?.i===i?row.worldKind?.reveal??'none':'none';
  if(s.start<row.duration*.35||reveal==='fractal-inside'&&!marker?.peak||reveal!=='none'&&used>=2)reveal='none';
  if(reveal!=='none')used++;
  return {pulse,snowStill:still,reveal};
 });
 // Brian (1 Dec): Sometimes Rain++ runs at 79 BPM, then 110 from the time change (project beat 128).
 const tempo=row.title.trim().toLowerCase()==='sometimes rain++'?[[0,79],[82.0106,110]]:undefined;
 return {sections:mapped,...(tempo?{tempo}:{}),...(world==='snow'?{snowOnset:own.snowOnset??[4,27],farGlobe:own.farGlobe??false}:{}),...(cloud?{bpm:122}:{} )};
}
