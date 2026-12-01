import type {RuntimeContext} from './runtime-context.ts';
const median=(a:number[])=>{const s=[...a].sort((a,b)=>a-b),i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2;};
/** DEV-only paired pass probes at the current paused native time; changes no authoring data. */
export async function measureReveal(input:RuntimeContext){
 const u=input.renderU,kind=u.uReveal.value.x,amount=u.uReveal.value.y;
 if(input.bridge.getSnapshot().phase==='playing'||amount<.5)throw Error('Pause in the middle of a reveal before measuring.');
 const wasScheduled=input.frame!==0;cancelAnimationFrame(input.frame);input.frame=0;
 try{
 const simulationSamples=kind===1||kind===2?await input.measureRevealSim?.()??[]:[];
 const pass=kind===2||kind===4||kind===6?'post':'body',samples:{off:number;on:number}[]=[];
 const offProbe=()=>{u.uReveal.value.y=0;const task=input.built.probePass(pass,12);u.uReveal.value.y=amount;return task;};
 // Warm both branches, then alternate measurement order to limit ordering bias.
 await offProbe();await input.built.probePass(pass,12);
 for(let i=0;i<8;i++){
  let off:number|null,on:number|null;
  if(i%2){on=await input.built.probePass(pass,12);off=await offProbe();}
  else{off=await offProbe();on=await input.built.probePass(pass,12);}
  if(off!==null&&on!==null)samples.push({off,on});
 }
 if(!samples.length)throw Error('GPU timer unavailable.');
 const delta=Math.max(0,median(samples.map(s=>s.on-s.off))),simulation=kind===1||kind===2?simulationSamples.length?median(simulationSamples):NaN:0;
 return {kind,pass,samples,simulationSamples,passDeltaMs:delta,simulationMedianMs:Number.isFinite(simulation)?simulation:null,totalMedianMs:Number.isFinite(simulation)?delta+simulation:null,simulationP95Ms:simulationSamples.length?[...simulationSamples].sort((a,b)=>a-b)[Math.min(simulationSamples.length-1,Math.floor(simulationSamples.length*.95))]:0,resolution:[input.width,input.height,input.dpr]};
 }finally{input.previous=0;if(wasScheduled)input.schedule();}
}
