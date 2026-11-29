/** A seek-pure bus prepared from the existing score, never the speaker volume.
 * Fixed 50 Hz envelope grid: 40 ms attack, 350–850 ms release. */
export const MODULATION_NAMES=['kick','bass','hats','pads','lead','bright','energy'] as const;
export interface ModulationBus {kick:number;bass:number;hats:number;pads:number;lead:number;bright:number;energy:number;beatPhase:number;barPhase:number;depth:number}
export const createModulationBus=():ModulationBus=>({kick:0,bass:0,hats:0,pads:0,lead:0,bright:0,energy:0,beatPhase:0,barPhase:0,depth:0});
export interface ModulationPlan {values:Float32Array;length:number;bpm:number;beatStart:number;coverage:'layers'|'score'|'none'}
export function prepareModulation(duration:number,data:Readonly<Record<string,readonly number[]>>|null,rate=4,bpm=120,layers?:Readonly<Record<string,readonly number[]>>|null,beatStart=0):ModulationPlan{
 const length=Math.ceil(duration*50)+2,values=new Float32Array(length*7),names=['drums','bass','air','pads','lead','brightness','energy'];
 const sample=(series:readonly number[]|undefined,t:number,hz:number)=>{if(!series?.length)return 0;const x=Math.max(0,Math.min(series.length-1,t*hz)),i=Math.floor(x);return (series[i]+((series[i+1]??series[i])-series[i])*(x-i))/255;};
 for(let i=0;i<length;i++){const t=i/50;for(let k=0;k<7;k++){
  const key=names[k],fallback=k===0||k===1?'low':k===2||k===5?'high':k===6?'energy':'mid';
  let raw=layers?.[key]?sample(layers[key],t,10):sample(data?.[fallback]??data?.energy,t,rate);
  if(k===0&&!layers?.drums){const phase=((t-beatStart)*bpm/60)%1;raw*=Math.exp(-Math.max(0,phase)*8);}
  const previous=i?values[(i-1)*7+k]:raw,release=k===3?.85:k===0?.35:.6;
  values[i*7+k]=previous+(raw-previous)*(1-Math.exp(-.02/(raw>previous?.04:release)));
 }}return {values,length,bpm:Number.isFinite(bpm)&&bpm>0?bpm:120,beatStart,coverage:layers?'layers':data?'score':'none'};
}
export function modulationAt(plan:ModulationPlan|null,time:number,role:number,progress:number,out:ModulationBus,quiet=false){
 const x=Math.max(0,Math.min((plan?.length??2)-1.00001,time*50)),i=Math.floor(x),f=x-i;
 for(let k=0;k<7;k++)out[MODULATION_NAMES[k]]=plan?plan.values[i*7+k]+(plan.values[(i+1)*7+k]-plan.values[i*7+k])*f:0;
 const phase=(time-(plan?.beatStart??0))*(plan?.bpm??120)/60;out.beatPhase=((phase%1)+1)%1;out.barPhase=((phase/4%1)+1)%1;
 out.depth=(quiet?.2:role===1?.8:role===2?.3:.45)*(.5+.5*out.energy)*(role===3?.5+.5*progress:1);return out;
}
/** behaviour 0 flow, 1 rise, 2 breath, 3 wall, 4 ash, 5 trails, 6 shapes;
 * depth scale; scene 0 planet, 1 deep field, 2 cloud, 3 horizon, 4 distant. */
export type MusicCue=[number,number,number];
export function validMusicCues(cues:unknown,count:number):cues is MusicCue[]{return Array.isArray(cues)&&cues.length===count&&cues.every(r=>Array.isArray(r)&&r.length===3&&r.every(Number.isFinite)&&Number.isInteger(r[0])&&r[0]>=0&&r[0]<=6&&r[1]>=0&&r[1]<=1&&Number.isInteger(r[2])&&r[2]>=0&&r[2]<=4);}
