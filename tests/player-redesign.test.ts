import test from 'node:test';
import assert from 'node:assert/strict';
import { playerDisclosure } from '../src/lib/player-disclosure.ts';
function fixture() {
 let now=0, id=0, expanded=false;
 const jobs=new Map<number,{at:number;fn:()=>void}>();
 const disclosure=playerDisclosure(value=>{expanded=value;}, {
  set(fn,ms) { jobs.set(++id,{at:now+ms,fn}); return id as unknown as ReturnType<typeof setTimeout>; },
  clear(id) { jobs.delete(id as unknown as number); },
 });
 return {disclosure,get expanded(){return expanded;}, advance(ms:number){now+=ms;for(const [id,job] of jobs)if(job.at<=now){jobs.delete(id);job.fn();}}};
}
test('player waits 1.5s away and re-entry cancels collapse',()=>{
 const f=fixture();f.disclosure.hover(true);assert(f.expanded);
 f.disclosure.hover(false);f.advance(1499);assert(f.expanded);
 f.disclosure.hover(true);f.advance(100);assert(f.expanded);
 f.disclosure.hover(false);f.advance(1500);assert(!f.expanded);
});
test('player stays expanded while focused or scrubbing outside its bounds',()=>{
 const f=fixture();f.disclosure.focus(true);f.disclosure.hover(false);f.advance(2000);assert(f.expanded);
 f.disclosure.scrub(true);f.disclosure.focus(false);f.advance(2000);assert(f.expanded);
 f.disclosure.scrub(false);f.advance(1499);assert(f.expanded);f.advance(1);assert(!f.expanded);
});
test('touch toggles, explicit close and unmount cancel pending work',()=>{
 const f=fixture();f.disclosure.toggle();assert(f.expanded);f.disclosure.toggle();assert(!f.expanded);
 f.disclosure.focus(true);f.disclosure.close();assert(!f.expanded);
 f.disclosure.toggle();f.disclosure.focus(false);f.disclosure.dispose();f.advance(2000);assert(f.expanded);
});

test('touch disclosure focus preserves the click toggle and holds details open',()=>{
 const f=fixture();f.disclosure.focus(true,false);assert(!f.expanded);
 f.disclosure.toggle();f.disclosure.hover(false);f.advance(2000);assert(f.expanded);
 f.disclosure.toggle();assert(!f.expanded);
});

test('outside dismissal clears retained touch focus and hover without interrupting scrubbing',()=>{
 const f=fixture();f.disclosure.focus(true);f.disclosure.hover(true);assert(f.expanded);
 f.disclosure.dismiss();assert(!f.expanded);f.advance(3000);assert(!f.expanded);
 f.disclosure.toggle();assert(f.expanded);f.disclosure.scrub(true);f.disclosure.dismiss();assert(f.expanded);
 f.disclosure.scrub(false);f.disclosure.dismiss();assert(!f.expanded);
 f.disclosure.focus(true);assert(f.expanded);
});

test('particle transport preserves recognisable play, pause and directional silhouettes',async()=>{
 const {transportMask,transportGrains}=await import('../src/components/player/particle-transport.ts');
 assert(transportMask('play',-6,0));assert(transportMask('play',9,0));assert(!transportMask('play',9,8));
 assert(transportMask('pause',-5,0));assert(transportMask('pause',5,0));assert(!transportMask('pause',0,0));
 for(let x=-12;x<=12;x++)for(let y=-12;y<=12;y++)assert.equal(transportMask('next',x,y),transportMask('previous',-x,y));
 for(const kind of ['play','pause','previous','next'] as const){
  const points=transportGrains(kind);assert.equal(points.length,240);assert.deepEqual(points,transportGrains(kind));
  assert(points.every(p=>Number.isFinite(p.x+p.y+p.dx+p.dy)&&Math.abs(p.x)<=12&&Math.abs(p.y)<=12&&Math.hypot(p.dx,p.dy)<=46.001));
 }
});
