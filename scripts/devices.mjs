// Provides devices tooling.
import {Color} from 'three';
import {DEVICE_NAMES,DEVICE_POOLS,COLOUR_MODES,defaultColourMode,prepareDevices,integrateRate} from '../src/components/stage/devices.ts';
import {prepareAlbumCurve,sampleAlbumCurve} from '../src/components/stage/album-weather.ts';
import {cardPlacements} from './album-storyboard.mjs';import {planProgression,introducedBy,escalationAt} from './progressions.mjs';
/** @param {{sections:any[],progression:string,wetness?:number[],overrides?:string[],modes?:string[],previousOpening?:{device:number,camera:number},previousPeak?:string,trackIndex?:number,allowed?:Set<string>|null,intensity?:number}} options */
export function assignDevices({sections,progression,wetness=[],overrides=[],modes=[],previousOpening,previousPeak,trackIndex=0,allowed=null,intensity=1,allowClose=true}){
 // Plan 40 I: only devices the album has introduced by this position; the pool order is kept.
 const open=allowed&&!allowed.has('*')?n=>allowed.has(n):()=>true,own=DEVICE_POOLS[progression].filter(open),pool=own.length?own:[...(allowed??[])].filter(n=>n!=='*'&&DEVICE_NAMES.includes(n));if(!pool.length)pool.push('tiny');
 // Fallback when the pool is exhausted: never a device the album hasn't introduced yet.
 const spare=!allowed||allowed.has('*')||allowed.has('tiny')?'tiny':'none';
 const used=new Set(),rows=[],events=[];let breakCount=0,round=0,peakDevice=pool[0];
 const eligible=(name,i)=>name!=='downpour'||progression==='F'||(wetness[i]??0)>=.4;
 if(peakDevice===previousPeak||!eligible(peakDevice,Math.max(0,sections.findIndex(s=>s.peak))))peakDevice=pool.find(n=>n!==previousPeak&&eligible(n,Math.max(0,sections.findIndex(s=>s.peak))))??spare;
 const choose=(i,avoid='none')=>{let options=pool.filter(n=>eligible(n,i)&&n!==avoid&&!used.has(n));if(!options.length){used.clear();round++;options=pool.filter(n=>eligible(n,i)&&n!==avoid);}const name=options[0]??spare;used.add(name);return name;};
 let beauty=0;
 for(const [i,s]of sections.entries()){
  let name='none',intensity=0,camera=(i+trackIndex)%3;const forced=overrides[i]&&overrides[i]!=='auto';
  if(s.break){if(pool.includes('void')&&breakCount++%2===0){name='void';used.add(name);}}
  else if(s.peak)name=peakDevice;
  else if(s.shift){const pick=pool.find(n=>['void','particles','digital'].includes(n)&&eligible(n,i)&&!used.has(n)&&DEVICE_NAMES.indexOf(n)!==rows.at(-1)?.[0]);if(pick){name=pick;used.add(pick);}else name=choose(i,DEVICE_NAMES[rows.at(-1)?.[0]??0]);}
  else if(s.drop||sections[i-1]?.break){const avoid=sections[i+1]?.peak?peakDevice:DEVICE_NAMES[rows.at(-1)?.[0]??0];name=choose(i,avoid);}
  if(forced)name=overrides[i];if(name!=='none')intensity=1;
  if(name==='tiny')camera=3;if(name==='closeup')camera=4;
  if(round&&name!=='none'&&!s.peak&&!forced)camera=round%2?4:3;
  const tone=s.beauty?beauty++%2:-1,id=DEVICE_NAMES.indexOf(name),mode=modes[i]&&modes[i]!=='auto'?modes[i]:defaultColourMode(id);
  rows.push([id,intensity,camera,tone,COLOUR_MODES.indexOf(mode),(forced?1:0)|(progression==='F'&&name==='downpour'?2:0)]);events.push({role:s.break?'break':s.peak?'peak':s.drop?'drop':s.build?'build':'section',round});
 }
 // Quiet openings alternate with a distinctive pool device when needed.
 if(!overrides[0]||overrides[0]==='auto'){
  if(rows[0][0]===0&&previousOpening?.device===0){const name=[...pool].reverse().find(n=>eligible(n,0)&&DEVICE_NAMES.indexOf(n)!==rows[1]?.[0])??spare;rows[0][0]=DEVICE_NAMES.indexOf(name);rows[0][1]=1;rows[0][2]=name==='tiny'?3:name==='closeup'?4:rows[0][2];}
  if(rows[0][2]===previousOpening?.camera&&![9,10].includes(rows[0][0]))rows[0][2]=(rows[0][2]+1)%3;
 }
 for(let i=rows.length-1;i>=0;i--)if(sections[i].build&&(!overrides[i]||overrides[i]==='auto')){const next=rows.slice(i+1).find((r,j)=>r[0]>0&&!sections[i+1+j].build),id=next?.[0]??DEVICE_NAMES.indexOf(pool.find(n=>eligible(n,i))??spare);rows[i][0]=id;rows[i][1]=.2;rows[i][2]=(i+trackIndex)%3;rows[i][4]=COLOUR_MODES.indexOf(defaultColourMode(id));}
 // Two adjacent full presentations never reuse a device; BUILD is its deliberate 20% preview.
 for(let i=1;i<rows.length;i++)if(rows[i][0]>0&&rows[i][0]===rows[i-1][0]&&!sections[i-1].build&&!sections[i].build&&(!overrides[i]||overrides[i]==='auto')&&(!overrides[i-1]||overrides[i-1]==='auto')){
  const at=sections[i].peak?i-1:i,name=choose(at,DEVICE_NAMES[rows[i][0]]);rows[at][0]=DEVICE_NAMES.indexOf(name);rows[at][1]=1;rows[at][2]=name==='tiny'?3:name==='closeup'?4:rows[at][2];rows[at][4]=COLOUR_MODES.indexOf(defaultColourMode(rows[at][0]));
 }
 const preferredClose=rows.findIndex((r,i)=>sections[i].peak&&(r[0]===9||r[2]===4||r[2]===2));let closeUsed=false;for(const [i,r]of rows.entries())if(!(overrides[i]&&overrides[i]!=='auto')){if(r[0]===9||r[2]===4||r[2]===2){if(!allowClose||closeUsed||preferredClose>=0&&i!==preferredClose){if(r[0]===9){r[0]=7;r[4]=0;}r[2]=1;}else closeUsed=true;}}
 // Plan 40 I: device strength grows across the album; explicit overrides keep full strength.
 for(const [i,r] of rows.entries())if(!(overrides[i]&&overrides[i]!=='auto'))r[1]=Math.round(r[1]*intensity*1000)/1000;
 return {rows,events,peak:DEVICE_NAMES[rows[Math.max(0,sections.findIndex(s=>s.peak))][0]]};
}
export function planAlbumDevices(rows,input){let previousOpening,previousPeak,clock=0,previousRate=1,evolutionStart=0;const curve=prepareAlbumCurve(input.album.keyframes.map(k=>[k.p,k.wetness,k.haze,k.warmth,k.daylight]));const result=rows.map((row,trackIndex)=>{
 const progression=input.tracks[row.id].progression,plan=planProgression(row,input),placements=cardPlacements(row.cards,row.majors,row.duration),flags=row.story.sections.map((s,i)=>{const m=row.majors.find(m=>Math.abs(m.t-s.start)<.011);return {break:!!m?.break||plan.sections[i].role==='break',drop:!!m?.drop,shift:!!m?.shift,theme:m?.theme||0,hit:!!m?.hit,build:!!m?.build,beauty:!!m?.beauty||plan.sections[i].role==='beauty',peak:!!m?.peak||plan.sections[i].role==='peak'};}),cards=row.story.sections.map(s=>placements.find(p=>p.active&&Math.abs(p.t-s.start)<.011)?.card),wetness=row.story.sections.map(s=>sampleAlbumCurve(curve,row.albumArc.range[0]+(row.albumArc.range[1]-row.albumArc.range[0])*s.start/row.duration).wetness);
 const esc=escalationAt(input,row.albumArc?.index??trackIndex),device=assignDevices({sections:flags,progression,wetness,allowClose:!row.title.toLowerCase().includes('cloud again'),overrides:cards.map(c=>c?.deviceOverride),modes:cards.map(c=>c?.colourMode),previousOpening,previousPeak,trackIndex,allowed:introducedBy(input,row.albumArc?.index??trackIndex),intensity:esc?.intensity??1});
 const deviceClock=[clock,previousRate,progression==='F'?-1:1],prepared=prepareDevices(row.story.sections,device.rows,deviceClock),last=prepared.at(-1);clock=last.offset+integrateRate(row.duration-last.start,2,last.previousRate,last.rate);previousRate=last.rate;previousOpening={device:device.rows[0][0],camera:device.rows[0][2]};previousPeak=device.peak;
 const nextRow=rows[trackIndex+1],firstCard=nextRow?cardPlacements(nextRow.cards,nextRow.majors,nextRow.duration).find(p=>p.active&&Math.abs(p.t-nextRow.story.sections[0].start)<.011)?.card:null;const evolution={start:evolutionStart,end:nextRow?(firstCard?.palette??nextRow.story.sections[0].look?.palette??planProgression(nextRow,input).sections[0].palette):plan.sections.at(-1).palette};evolutionStart+=row.story.sections.length;
 const world=input.worlds?.[row.id];
 return {id:row.id,rows:device.rows,clock:deviceClock,evolution,colours:beautyTones(world?[world.body,world.light,world.accent]:row.doc.palette??row.palette),flags,events:device.events,wetness,intensity:esc?.intensity??1,world:world?{space:world.space,accent:world.accent,shadow:world.shadow,stars:world.stars,camera:world.camera??(.95-(row.albumArc?.index??trackIndex)*.025)}:null};
 });for(let i=0;i<result.length;i++)result[i].evolution.m=[result[i-1]?.rows.at(-1)[4]??result[i].rows[0][4],result[i+1]?.rows[0][4]??result[i].rows.at(-1)[4]];return result;}

export function beautyTones(cover){const warm=cover.map(hex=>{const c=new Color(hex),h=c.getHSL({h:0,s:0,l:0});return {c,h};}).filter(({h})=>(h.h<.16||h.h>.91)&&h.s>.12).sort((a,b)=>b.h.s-a.h.s);if(!warm.length)return ['#d8a84e','#d98778'];const first=warm[0].c.clone(),second=(warm[1]?.c??warm[0].c).clone();if(!warm[1])second.offsetHSL(0,-.08,.12);return ['#'+first.getHexString(),'#'+second.getHexString()];}
