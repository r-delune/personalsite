/** Private device indices are stable on disk and in shader uniforms. */
export const DEVICE_NAMES=['none','rising','downpour','void','snowfall','orbit','vortex','backlight','flip','closeup','tiny','digital','particles'] as const;
export type DeviceName=typeof DEVICE_NAMES[number];
export const COLOUR_MODES=['spread','depth','height','age'] as const;
export const DEVICE_POOLS:Record<string,readonly DeviceName[]>={A:['backlight','void','particles','downpour','flip','tiny'],B:['closeup','digital','orbit','rising','snowfall','tiny'],C:['downpour','vortex','void','snowfall','closeup','particles'],D:['closeup','digital','flip','particles','void','rising','tiny'],E:['orbit','particles','snowfall','void','rising','tiny'],F:['rising','closeup','void','downpour','tiny','digital']};
/** [device, intensity, camera, beauty tone (-1 off), colour mode, forced/ash flags]. */
export type DeviceRow=[number,number,number,number,number,number?];
export const defaultColourMode=(id:number)=>id===1||id===2?'height':id===5||id===6?'age':id===9||id===10?'depth':'spread';
export const deviceRate=(id:number,base=1)=>id===1?-1:id===2?2.5:id===4?.08:base;
const smooth=(v:number)=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v);};
export function deviceBlend(age:number,ease=1,reduced=false){return reduced?Number(age>=0):age<0?.7*smooth((age+ease)/ease):.7+.3*smooth(age/ease);}
export function integrateRate(t:number,d:number,a:number,b:number){const u=Math.max(0,Math.min(t,d));return a*u+(b-a)*(u*u*u/(d*d)-u*u*u*u/(2*d*d*d))+Math.max(0,t-d)*b;}
export function prepareDevices(sections:{start:number;end:number}[],rows:DeviceRow[],clock:[number,number,number?]=[0,1,1]){let offset=clock[0],previousRate=clock[1];return sections.map((s,i)=>{const r=rows[i],rate=deviceRate(r[0],clock[2]??1),ease=[3,11,12].includes(r[0])||[3,11,12].includes(rows[i-1]?.[0]??-1)?2:r[0]===8||rows[i-1]?.[0]===8?2.25:1,entry={...s,row:r,previous:rows[i-1]??[0,0,r[2],-1,0,0] as DeviceRow,ease,offset,previousRate,rate};offset+=integrateRate(s.end-s.start,2,previousRate,rate);previousRate=rate;return entry;});}
export const createDeviceFrame=()=>({index:0,from:0,fromGain:0,to:0,toGain:0,cameraFrom:0,cameraTo:0,blend:1,clock:0,rate:1,beauty:0,beautyPrevious:0,beautyTone:-1,beautyPreviousTone:-1,mode:0,forced:false});
export function devicesAt(plan:ReturnType<typeof prepareDevices>,time:number,reduced=false,out=createDeviceFrame()){
 let i=0;while(i+1<plan.length&&time>=plan[i+1].start-(reduced?0:plan[i+1].ease))i++;
 const s=plan[i],age=time-s.start,b=deviceBlend(age,s.ease,reduced);out.index=i;out.from=s.previous[0];out.fromGain=s.previous[1]*(1-b);out.to=s.row[0];out.toGain=s.row[1]*b;out.cameraFrom=s.previous[2];out.cameraTo=s.row[2];out.blend=b;out.mode=s.row[4];out.forced=!!((s.row[5]??0)&1);
 let physical=0;while(physical+1<plan.length&&time>=plan[physical+1].start)physical++;const p=plan[physical],t=Math.max(0,time-p.start);out.clock=p.offset+integrateRate(t,2,p.previousRate,p.rate);out.rate=reduced?0:p.previousRate+(p.rate-p.previousRate)*smooth(t/2);
 let bi=0;while(bi+1<plan.length&&time>=plan[bi+1].start-(reduced?0:plan[bi+1].row[3]>=0||plan[bi].row[3]>=0?2:0))bi++;
 const beauty=plan[bi],beautyAge=time-beauty.start,beautyMix=reduced?Number(beautyAge>=0):beautyAge<0?.7*smooth((beautyAge+2)/2):.7+.3*smooth(beautyAge/(beauty.row[3]>=0?2:3));
 out.beautyTone=beauty.row[3];out.beautyPreviousTone=beauty.previous[3];out.beauty=beauty.row[3]>=0?.7*beautyMix:0;out.beautyPrevious=beauty.previous[3]>=0?.7*(1-beautyMix):0;return out;
}
export function validDevices(rows:unknown,count:number):rows is DeviceRow[]{return Array.isArray(rows)&&rows.length===count&&rows.every(r=>Array.isArray(r)&&r.length>=5&&r.length<=6&&r.every(Number.isFinite)&&Number.isInteger(r[0])&&r[0]>=0&&r[0]<DEVICE_NAMES.length&&r[1]>=0&&r[1]<=1&&Number.isInteger(r[2])&&r[2]>=0&&r[2]<=4&&Number.isInteger(r[3])&&r[3]>=-1&&r[3]<=1&&Number.isInteger(r[4])&&r[4]>=0&&r[4]<4&&(r[5]===undefined||Number.isInteger(r[5])&&r[5]>=0&&r[5]<=3));}

export const wetDeviceGain=(wetness:number,forced=false,ash=false)=>forced||ash?1:smooth((wetness-.4)/.1);
