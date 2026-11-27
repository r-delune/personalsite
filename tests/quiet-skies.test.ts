import test from 'node:test';
import assert from 'node:assert/strict';
import {allowsLateLines,lateLineGate,lateLineFrame} from '../src/components/stage/quiet-skies.ts';
import {validParticleRain} from '../src/components/stage/particle-weather.ts';
import {quietSkyCards} from '../scripts/quiet-skies.mjs';
import {stripWeather} from '../src/components/stage/weather-cards.ts';
const sections=[0,30,60,90].map((start,i)=>({start,end:(i+1)*30,rung:[2,3,5,2][i]}));
const card=(at:number,status='draft')=>({anchor:{fallbackT:at},status,rung:at===60?5:2,rain:'auto',weather:{look:null,lines:'wake',rain:'veil',mist:true,overrides:{amount:.6,gust:.2}}});
test('album lines are limited to five tracks and never three consecutive tracks',()=>{
 const titles=['Outhere','Kohnut Charm','Cloud Again','Sometimes Rain++','Roundy DN','Eve','Atlya','AiMB','Sa Pa'];
 assert.equal(titles.filter(allowsLateLines).length,5);
 for(let i=0;i<7;i++)assert(!titles.slice(i,i+3).every(allowsLateLines));
 assert(!allowsLateLines('Cloud Again'));
});
test('line gate requires Reveal and a full arrival after 40 percent',()=>{
 assert.equal(lateLineGate(sections,120),66);
 assert.equal(lateLineGate([{start:0,end:60,rung:5},{start:60,end:120,rung:2}],120),Infinity);
 assert.equal(lateLineGate([{start:0,end:80,rung:2},{start:80,end:120,rung:5}],120),80);
});
test('migration preserves reviewed/redo/source cards and rain amount, and is idempotent',()=>{
 const cards=[card(0),card(30,'looks-right'),card(60,'redo'),card(90)];
 const row={title:'Roundy DN',duration:120,doc:{cardsOnly:true},cards,story:{sections}};
 const before=JSON.stringify(cards),result=quietSkyCards(row);
 assert.equal(JSON.stringify(cards),before);
 assert.equal(result.cards[0].weather.lines,'off');assert.equal(result.cards[3].weather.lines,'wake');
 assert.deepEqual(result.cards[0].rain,{amount:.6,wind:.2,arrive:true});assert.equal(result.cards[0].weather.rain,'off');
 assert.equal(result.cards[1],cards[1]);assert.equal(result.cards[2],cards[2]);assert(result.conflicts.length>=2);
 assert.equal(quietSkyCards({...row,cards:result.cards}).changes.length,0);
 assert.deepEqual(quietSkyCards({...row,doc:{cardsOnly:false}}).cards,cards);
 const cloud=quietSkyCards({...row,title:'Cloud Again'});assert.equal(cloud.cards[3].weather.lines,'off');
});
test('line growth is clock-pure, starts at three faint limb lines, and relaxes in Return',()=>{
 const rows=[{at:0,on:false},{at:60,on:true},{at:90,on:true},{at:110,on:true}];
 assert.equal(lateLineFrame(rows,59,120).gain,0);
 assert.equal(lateLineFrame(rows,60,120).density,3);
 assert.equal(lateLineFrame(rows,60,120).gain,0);
 assert(lateLineFrame(rows,68,120).gain<lateLineFrame(rows,80,120).gain);
 assert(lateLineFrame(rows,105,120).reach>lateLineFrame(rows,80,120).reach);
 const start=lateLineFrame(rows,110,140),end=lateLineFrame(rows,130,140);
 assert(end.speed<start.speed);assert(end.density<start.density);assert(end.gain>0);
 assert.deepEqual(end,lateLineFrame(rows,130,140));
});
test('particle rain contracts reject malformed state and stay out of public projection',()=>{
 const rain={amount:.6,wind:.2,arrive:true};assert(validParticleRain(rain));
 for(const bad of [{...rain,amount:NaN},{...rain,wind:2},{amount:.6,wind:.2},{...rain,extra:1}])assert(!validParticleRain(bad));
 assert.equal(stripWeather({sections:[{rain}]}).sections[0].rain,undefined);
});
