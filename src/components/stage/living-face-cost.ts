import type {RuntimeContext} from './runtime-context.ts';
/** Dev-only, isolated on/off body-pass query. No estimate when timer support is absent. */
export async function measureLivingFace(input:RuntimeContext){
 const value=input.renderU.uWorldFace.value,amount=value.y;
 if(input.bridge.getSnapshot().phase==='playing'||amount<.5)throw Error('Solo a living face and pause before measuring.');
 const wasScheduled=input.frame!==0;cancelAnimationFrame(input.frame);input.frame=0;
 const fullDpr=window.devicePixelRatio||1;input.built.setSize(input.width,input.height,fullDpr);
 const samples:{off:number;on:number}[]=[];
 const off=()=>{value.y=0;const task=input.built.probePass('body',12);value.y=amount;return task;};
 try{await off();await input.built.probePass('body',12);for(let i=0;i<8;i++){let a:number|null,b:number|null;if(i%2){b=await input.built.probePass('body',12);a=await off();}else{a=await off();b=await input.built.probePass('body',12);}if(a!==null&&b!==null)samples.push({off:a,on:b});}
 if(!samples.length)throw Error('GPU timer unavailable.');const delta=samples.map(p=>p.on-p.off).sort((a,b)=>a-b),mid=Math.floor(delta.length/2),median=delta.length%2?delta[mid]:(delta[mid-1]+delta[mid])/2;
 return {family:value.x,medianExtraMs:Math.max(0,median),budgetMs:1.5,withinBudget:median<=1.5,resolution:[input.width,input.height,fullDpr],physicalPixels:[Math.round(input.width*fullDpr),Math.round(input.height*fullDpr)],samples};
 }finally{input.built.setSize(input.width,input.height,input.dpr);value.y=amount;input.previous=0;if(wasScheduled)input.schedule();}
}
