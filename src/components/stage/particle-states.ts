/** Stable private particle-state IDs. Public shuffle uses only the non-signature subset. */
export const PARTICLE_STATES=['halo','rain','still','smoke','void','swarm','burst','embers'] as const;
export type ParticleState=typeof PARTICLE_STATES[number];
export const TEXTURES=['shafts','fog','aurora','ink','bokeh','film','warp'] as const;
/** state, rain target, wind, texture technique, role (0 plain, 1 drop/hit/peak, 2 beauty/fade). */
export type ParticleCue=[number,number,number,number,number];
export const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export const createParticleFrame=()=>({index:0,from:0,to:0,mix:1,rain:0,wind:0,texture:0,void:0,age:0});
export function particleStateAt(sections:readonly {start:number;end:number}[],cues:readonly ParticleCue[],time:number,out=createParticleFrame(),settle=false){
 let i=0;while(i+1<sections.length&&time>=sections[i+1].start)i++;
 const cue=cues[i],prev=cues[Math.max(0,i-1)],age=time-sections[i].start;
 // Lead-ins finish most of the motion on the locator; quiet states retain a soft tail.
 let fromState=cues[0][0],toState=fromState;
 for(let j=1;j<=i;j++){fromState=toState;if(sections[j].end-sections[j].start>=2)toState=cues[j][0];}
 const duration=Math.max(2,Math.min(sections[i].end-sections[i].start,toState===4?5:toState===1?6:4.5)); // Brian (1 Dec): never sudden, but a short section still finishes its fade
 const blend=settle||i===0?1:smooth(Math.max(0,age)/duration);
 out.index=i;out.from=fromState;out.to=toState;out.mix=blend;out.age=age;out.texture=cue[3];
 out.void=(fromState===4?1:0)*(1-blend)+(toState===4?1:0)*blend;
 const r=settle||i===0?1:smooth(age/5);
 out.rain=prev[1]+(cue[1]-prev[1])*r;out.wind=prev[2]+(cue[2]-prev[2])*r;
 return out;
}
export function validParticleCues(cues:unknown,count:number):cues is ParticleCue[]{return Array.isArray(cues)&&cues.length===count&&cues.every(r=>Array.isArray(r)&&r.length===5&&r.every(Number.isFinite)&&Number.isInteger(r[0])&&r[0]>=0&&r[0]<8&&r[1]>=0&&r[1]<=1&&r[2]>=0&&r[2]<=1&&Number.isInteger(r[3])&&r[3]>=0&&r[3]<7&&[0,1,2].includes(r[4]));}
