import {test} from 'node:test';import assert from 'node:assert/strict';import {boundedFraming} from '../src/components/stage/framing.ts';
test('all device, world and scene radii fit the shorter side with room for a title',()=>{for(const a of [16/9,390/844])for(const r of [.22,.68,.95,1.4,2.4])for(const world of [.55,1,1.6]){const f=boundedFraming(r*world,0,-1.4,a,true);assert(f.r/Math.min(1,a)<=.620001);assert(f.x+f.r<=a+.001);assert(f.y+f.r<1);assert(f.y-f.r>-1);}});

test('browse centre keeps the capped globe and its sky visible on phone and desktop',()=>{for(const aspect of [390/844,16/9]){const f=boundedFraming(.8,aspect*1.08+.02,-1.48,aspect,false);assert(f.x-f.r<aspect);assert(f.y+f.r>-1);assert(f.x<aspect);assert(f.y>=-.55);assert(f.r<=.62*Math.min(1,aspect));}});
