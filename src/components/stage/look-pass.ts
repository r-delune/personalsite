import {toLab,labRGB,type Lab} from './surface-colour.ts';
import type {Storyboard} from './storyboard.ts';
/** Plan G is an opt-in render treatment. No musical structure is rewritten. */
export const LOOK_RINGS={tilt:.38,squash:.28,radii:[1.32,1.46,1.62],playhead:1.79} as const;
export type ColourRoles={deep:Lab;body:Lab;key:Lab;air:Lab;warnings:string[]};
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
function shaped(source:Lab,L:number,c:number):Lab{
 const hue=Math.atan2(source[2],source[1]);let out:Lab=[L,c*Math.cos(hue),c*Math.sin(hue)];
 // Gamut-map by chroma alone, retaining the source hue and role lightness.
 for(let i=0;i<40&&labRGB(out).some(v=>v<0||v>1);i++){c*=.94;out=[L,c*Math.cos(hue),c*Math.sin(hue)];}return out;
}
export function colourRoles(palette:readonly string[],authored=false,alternate=false,emphasis?:{key?:number;air?:number}):ColourRoles{
 const labs=palette.map(toLab),sorted=[...labs].sort((a,b)=>a[0]-b[0]),neutral=[...labs].sort((a,b)=>Math.hypot(a[1],a[2])-Math.hypot(b[1],b[2])),warm=[...labs].sort((a,b)=>a[2]-b[2]),warnings:string[]=[];
 const chroma=(x:Lab)=>Math.hypot(x[1],x[2]);let key=warm.at(-1)!,air=warm[0];
 if(alternate){key=warm[0];air=warm.at(-1)!;}
 if(emphasis?.key!==undefined)key=labs[emphasis.key];
 if(emphasis?.air!==undefined)air=labs[emphasis.air];
 const mono=labs.every(l=>chroma(l)<.015);
 if(mono){warnings.push(authored?'authored near-neutral: keep hue/chroma; highlight chroma floors unavailable':'monochrome temperature fallback: source neutral hue +15 degrees key / -15 degrees air');if(!authored){const h=Math.atan2(key[2],key[1]);key=[key[0],.08*Math.cos(h+Math.PI/12),.08*Math.sin(h+Math.PI/12)];air=[air[0],.06*Math.cos(h-Math.PI/12),.06*Math.sin(h-Math.PI/12)];}}
 const roles:ColourRoles={deep:shaped(sorted[0],.10,Math.min(.025,chroma(sorted[0]))),body:shaped(neutral[0],.45,Math.min(.04,chroma(neutral[0]))),key:shaped(key,.87,mono&&authored?chroma(key):Math.max(.08,chroma(key))),air:shaped(air,.69,mono&&authored?chroma(air):Math.max(.06,chroma(air))),warnings};
 const h=(v:Lab)=>Math.atan2(v[2],v[1])*180/Math.PI,d=Math.abs(h(roles.body)-h(roles.deep));
 if(Math.min(d,360-d)<25&&Math.abs(chroma(roles.body)-chroma(roles.deep))<.06){warnings.push(authored?'authored palette cannot meet hue/chroma separation: review this section; deep/air darkness fallback only':'cover cannot meet hue/chroma separation: dark desaturated air background fallback');roles.deep=shaped(air,.08,Math.min(.018,chroma(air)));}
 if(Math.hypot(roles.key[1],roles.key[2])<.079)warnings.push('key chroma floor unavailable after hue-preserving gamut mapping');
 if(Math.hypot(roles.air[1],roles.air[2])<.059)warnings.push('air chroma floor unavailable after hue-preserving gamut mapping');
 return roles;
}
export function prepareLookRoles(story:Storyboard,alternate=false){return story.sections.map(s=>({start:s.start,end:s.end,authored:!!s.look,poseAuthored:!!s.look||story.arc?.source==='reviewed'||story.arc?.source==='locators',roles:colourRoles(s.look?.palette??story.palette,!!s.look,alternate,s.paletteEmphasis)}));}
const ROLE_NAMES=['deep','body','key','air'] as const;
/** OKLab interpolation within each role; writes preallocated linear-RGB vectors. */
export function sampleLookRoles(plan:ReturnType<typeof prepareLookRoles>,index:number,blend:number,out:readonly {set(x:number,y:number,z:number):unknown}[],minor=0){
 const current=plan[index].roles,previous=plan[Math.max(0,index-1)].roles;
 for(let i=0;i<4;i++){
  const k=ROLE_NAMES[i],a=previous[k],b=current[k];let L=a[0]+(b[0]-a[0])*blend,A=a[1]+(b[1]-a[1])*blend,B=a[2]+(b[2]-a[2])*blend;
  // Minors exchange source tone roles only on highlights, with bounded commit.
  if(i>=2){const alt=current[i===2?'air':'key'],f=clamp(minor*.25,0,.25);A+=(alt[1]-A)*f;B+=(alt[2]-B)*f;}
  const l=(L+.3963377774*A+.2158037573*B)**3,m=(L-.1055613458*A-.0638541728*B)**3,s=(L-.0894841775*A-1.291485548*B)**3;
  out[i].set(Math.max(0,4.0767416621*l-3.3077115913*m+.2309699292*s),Math.max(0,-1.2684380046*l+2.6097574011*m-.3413193965*s),Math.max(0,-.0041960863*l-.7034186147*m+1.707614701*s));
 }
}
function framingScale(story:Storyboard,index:number){const s=story.sections[index];if(s.look||story.arc?.source==='reviewed'||story.arc?.source==='locators')return 1;const rung=s.rung??3;return rung<=2?.75:rung===3?1:rung===4?1.12:1.2;}
/** Camera values sampled on majors only; authored poses and phones keep centre. */
export function lookFraming(story:Storyboard|null,time:number,seed:number,mobile:boolean,reduced:boolean,out={scale:1,x:0}){
 out.scale=1;out.x=0;if(!story?.arc)return out;
 let i=0;while(i+1<story.sections.length&&time>=story.sections[i+1].start)i++;
 const a=framingScale(story,Math.max(0,i-1)),b=framingScale(story,i),u=reduced?1:clamp((time-story.sections[i].start)/3,0,1),q=i?u*u*(3-2*u):1;
 out.scale=a+(b-a)*q;out.x=mobile?0:(seed>.5?1:-1)*.20*((1-a)/.25*(1-q)+(1-b)/.25*q);return out;
}

/** Visible cover-derived fallback before any asynchronous storyboard arrives. */
export function initialLookRoleColours(palette:readonly string[]){const r=colourRoles(palette);return [r.deep,r.body,r.key,r.air].map(labRGB);}
