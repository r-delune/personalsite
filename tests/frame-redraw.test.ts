import {test} from 'node:test';import assert from 'node:assert/strict';import {createFrameScheduler} from '../src/components/stage/frame-scheduler.ts';import type {RuntimeContext} from '../src/components/stage/runtime-context.ts';
test('direct redraw samples newly loaded native-time plans before rendering, without advancing elapsed time',()=>{
 const calls:string[]=[];let staleIndex=17;
 const context={stillGeneration:0,destroyed:false,contextLost:false,frozen:()=>false,reduced:()=>false,step:(_now:number,dt:number)=>{assert.equal(dt,0);calls.push('sample');staleIndex=0;},draw:()=>{assert.equal(staleIndex,0);calls.push('draw');},options:{},stats:{}} as unknown as RuntimeContext;
 createFrameScheduler(context).renderNow();assert.deepEqual(calls,['sample','draw']);
});
