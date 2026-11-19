import heritage from '../../../inputs/signatures.json' with {type:'json'};
import type { Storyboard } from './storyboard.ts';

export const SIGNATURES=['storm','rain','river','corona','none'] as const;
export type Signature=typeof SIGNATURES[number];
export const isSignature=(value:unknown):value is Signature=>SIGNATURES.includes(value as Signature);
export interface SignaturePlan {kind:Signature;strength:number;at:number;lead:number;strictPeak?:boolean}
export interface SignatureFrame {amount:number;spread:number;direction:number;age:number}
export const createSignatureFrame=():SignatureFrame=>({amount:0,spread:0,direction:0,age:0});
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function prepareSignature(story:Storyboard,ladder=true):SignaturePlan|null {
  if(story.peakAt===undefined||!Number.isFinite(story.peakAt))return null;
  const section=story.sections.find(s=>story.peakAt!>=s.start&&story.peakAt!<s.end)??story.sections.at(-1)!;
  if(section.signature===false)return null;
  const character=section.character??'flowing';
  const slug=story.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const inherited=(heritage as Record<string,unknown>)[slug];
  let kind:Signature=story.signature??(isSignature(inherited)?inherited:character==='driving'?'storm':character==='bright'?'corona':character==='deep'?'rain':'river');
  let strength=story.signatureStrength??(character==='still'?.5:1);
  // Use the same ambient test as the hit generator; no full storm in a hush.
  const ambient=!story.sections.some(s=>s.character==='driving');
  if(ambient&&!(ladder&&story.arc?.signatureOverride)&&(kind==='storm'||kind==='corona'))kind='river';
  // Corona is a later family; retain its authored choice and use a soft storm.
  if(kind==='corona'){kind='storm';strength*=.6;}
  let at=story.peakAt;
  const hit=story.hits?.find(h=>Math.abs(h[0]-at)<=.5);
  if(hit&&(!story.arc||!ladder))at=hit[0];
  if(story.arc&&ladder)return {kind,strength,at:story.arc.peak,lead:0,strictPeak:true};
  return {kind,strength,at,lead:Math.max(4,Math.min(12,story.bpm&&story.bpm>0?960/story.bpm:8))};
}
/** Playback-clock envelope; seeking reconstructs motion, never fires a burst. */
export function signatureAt(plan:SignaturePlan|null,t:number,out:SignatureFrame,reduced=false,suppressedAt=-Infinity,build=true) {
  out.amount=out.spread=out.direction=out.age=0;
  if(!plan||plan.kind==='none'||reduced)return out;
  const age=t-plan.at;
  if(plan.strictPeak){
    if(age<0||age>=8||suppressedAt>=plan.at)return out;
    out.age=age;out.direction=plan.kind==='rain'?-1:0;out.amount=smooth(age/.75)*(1-smooth((age-5)/3))*plan.strength;out.spread=smooth(age/.75);
    if(plan.kind==='river'){out.amount*=.7;out.spread*=.35;}if(plan.kind==='rain')out.amount*=.7;return out;
  }
  if(age < -plan.lead||age>=8)return out;
  out.age=t-(plan.at-plan.lead);
  out.direction=plan.kind==='rain'?-1:0;
  if(age<0){
    if(!build)return out;
    out.amount=.6*smooth((age+plan.lead)/plan.lead);
  }else{
    out.amount=age<.25?.6+.4*smooth(age/.25):age<5?1:1-smooth((age-5)/3);
    out.spread=smooth(age/.25);
    if(suppressedAt>=plan.at-plan.lead&&suppressedAt<=t&&age<.25){out.amount=1;out.spread=1;}
  }
  if(plan.kind==='river'){out.amount*=.7;out.spread*=.35;}
  if(plan.kind==='rain'){out.amount*=.7;out.spread=1;}
  out.amount*=plan.strength;
  return out;
}

/** Album texture reuses the signature's dust cohort and uniforms. */
export function rainTextureAt(story:Storyboard|null,t:number,out:SignatureFrame,reduced=false,quality=1,enabled=true) {
  if(!enabled||!story?.rainTexture||reduced||quality<.5||out.amount>0)return out;
  const section=story.sections.find(s=>t>=s.start&&t<s.end);
  if(!section||section.rain==='off'||(section.rung??1)>=3)return out;
  // The existing ownership handoff hides moved particles through amount .288.
  // Keep a small visible cohort above that threshold at every supported tier.
  const strength=section.break?.34:(section.rung??1)===1?.32:.30;
  out.amount=.288+(strength-.288)*quality;
  out.spread=.45;out.direction=-1;out.age=t;
  return out;
}
