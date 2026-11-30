// Provides particle states tooling.
import {PARTICLE_STATES} from '../src/components/stage/particle-states.ts';
export function editDistance(a,b){const row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let prev=row[0];row[0]=i;for(let j=1;j<=b.length;j++){const old=row[j];row[j]=Math.min(row[j]+1,row[j-1]+1,prev+(a[i-1]!==b[j-1]));prev=old;}}return row[b.length];}
const VOCAB={rain:['rain','raining','drizzle','storm','wet'],still:['still','sparse','empty','alone','quiet'],smoke:['noise','texture','grit'],void:['void','black hole','dark','gone'],swarm:['swirl','spin'],pulse:['pulse','throb']};
export function particleHints(label=''){const text=label.toLowerCase(),words=text.match(/[a-z]+/g)??[],hints=[];for(const [state,terms]of Object.entries(VOCAB))for(const term of terms)if(term.includes(' ')?text.includes(term):words.some(w=>w===term||term.length>=5&&w.length>=5&&editDistance(w,term)<=1)){hints.push({state,word:term,source:label});break;}return hints;}
export function planParticleStates(row,trackIndex=0,voidBudget={used:0}){
 let breaks=0;const used=new Set(),counts=new Map(),durations=new Map(),hints=[];const wet=/cloud again|sometimes rain|eve/i.test(row.title),slug=row.title.toLowerCase();
 const cues=row.story.sections.map((s,i)=>{
  const m=row.majors.find(m=>Math.abs(m.t-s.start)<.011)??{},h=particleHints(m.rawName??m.name??s.label??''),flags=row.deviceAudit?.flags?.[i]??m;hints.push(h);
  let state=flags.break?(['still','smoke','void'][breaks++%3]):flags.build?'swarm':flags.beauty?'embers':flags.drop?'burst':flags.peak?(wet?'rain':'halo'):i%3===0?'smoke':'halo';
  for(const hint of h)if(hint.state!=='pulse')state=hint.state;
  if(flags.shift)state=PARTICLE_STATES.find(n=>!used.has(n)&&n!=='void'&&n!=='burst')??'smoke';
  if(m.fadeout||s.act==='outro'&&i===row.story.sections.length-1)state='still';
  let amount=0;const progress=i/Math.max(1,row.story.sections.length-1);
  // Cloud Again: visible rain from the first riff, only ever growing until the peak (Brian, 29 Nov).
  if(slug.includes('cloud again'))amount=flags.peak?1:.32+.6*progress;
  else if(slug.includes('sometimes rain'))amount=flags.break?.2:flags.peak?1:.8;
  else if(slug.includes('roundy'))amount=.25*(1-progress);
  else if(slug.includes('eve'))amount=.4;
  else if(slug.includes('atlya'))amount=.18*(1-progress);
  else if(slug.includes('sa pa')){const rainAt=row.majors.find(m=>particleHints(m.rawName??m.name).some(h=>h.state==='rain'))?.t??row.duration*.65;amount=s.start>=rainAt?(flags.peak?1:.25+.75*progress):0;if(i===row.story.sections.length-1)amount=.2;}
  const rainHint=h.find(h=>h.state==='rain');if(rainHint)amount=Math.max(amount,slug.includes('cloud again')&&i===0?.32:({drizzle:.2,storm:.9}[rainHint.word]??.5));
  if(amount>.12&&!flags.break&&!flags.build&&!flags.beauty)state='rain';
  if(state==='embers'&&(counts.get('embers')??0)>=2)state='smoke';
  if(state==='void'&&(voidBudget.used>=2||breaks<2))state='smoke';
  const card=row.cards.find(c=>Math.abs(c.anchor.fallbackT-s.start)<.011);if(card?.particles&&card.particles!=='auto')state=card.particles;
  if(!card?.particles&&(durations.get(state)??0)+(s.end-s.start)>row.duration*.4&&row.story.sections.length>=3)state=['smoke','still','swarm','embers','halo'].filter(n=>n!==state&&(amount<=.12||n!=='halo')&&(n!=='embers'||(counts.get('embers')??0)<2)).sort((a,b)=>(counts.get(a)??0)-(counts.get(b)??0))[0];
  if(state==='void')voidBudget.used++;used.add(state);counts.set(state,(counts.get(state)??0)+1);durations.set(state,(durations.get(state)??0)+s.end-s.start);
  return [PARTICLE_STATES.indexOf(state),Math.round(amount*100)/100,Math.min(.8,amount*.65), (i+trackIndex)%7,flags.drop||flags.peak||flags.hit?1:flags.beauty||m.fadeout?2:0];
 });
 if(slug.includes('cloud again')){const peak=cues.findIndex(c=>c[1]>=1);let most=0;for(const [i,c] of cues.entries()){if(peak<0||i<=peak){most=Math.max(most,c[1]);c[1]=most;c[2]=Math.min(.8,most*.65);}}}
 if(cues.length>=3&&new Set(cues.map(c=>c[0])).size<3){for(let i=0;i<2;i++)cues[i][0]=PARTICLE_STATES.indexOf(['smoke','swarm'][i]);}
 return {cues,hints};
}
