import {LIVING_FACES} from './living-face.ts';
import {PARTICLE_STATES,TEXTURES} from './particle-states.ts';
import {SURFACE_LAYERS} from './surface-synth.ts';
import {FACES} from './faces.ts';
import {DEVICE_NAMES} from './devices.ts';
import {WORLDS,REVEALS,type World} from './worlds.ts';
import type {StageUniforms} from './scene.ts';
export const TECHNIQUE_STATUSES=['on','moment','peak','available','off'] as const;
export type TechniqueStatus=typeof TECHNIQUE_STATUSES[number];
export interface TechniqueChoice {status:TechniqueStatus;improv:boolean}
export interface TechniqueFrame {u:StageUniforms;time:number;age:number;amount:number;world?:World;legacy?:boolean;reveal?:number}
export interface Technique extends TechniqueChoice {code:number;id:string;name:string;family:string;description:string;source:string;drive:(f:TechniqueFrame)=>void}
const rows:Technique[]=[];
function add(code:number,id:string,name:string,family:string,description:string,source:string,drive:Technique['drive'],status:TechniqueStatus='available',improv=false){rows.push({code,id,name,family,description,source,drive,status,improv});}
const sky=(kind:number)=>(f:TechniqueFrame)=>{f.u.uCatalogueSky.value.x=kind;f.u.uCatalogueSky.value.y=f.amount;};
add(1,'sky-nebula','Nebula','Sky','Soft clouds of distant coloured light.','atmosphere-glsl.ts / catalogue sky 1',sky(1));
add(2,'sky-mist','Mist / cloud wash','Sky','A short, drifting cloud swell behind the globe.','atmosphere-glsl.ts / catalogue sky 2',sky(2),'moment',true);
add(3,'sky-glow','Glow wash','Sky','A gentle pool of coloured light in the later sky.','atmosphere-glsl.ts / catalogue sky 3',sky(3),'moment',true);
add(4,'sky-aurora','Aurora','Sky','Soft curtains that breathe behind the world.','atmosphere-glsl.ts / catalogue sky 4',sky(4),'peak',true);
add(5,'sky-shafts','Light shafts','Sky','Long, faint beams spreading through the dark.','atmosphere-glsl.ts / catalogue sky 5',sky(5));
add(6,'sky-glints','Star glints','Sky','Small points of steady light behind the globe.','atmosphere-glsl.ts / catalogue glints',f=>{f.u.uCatalogueSky.value.z=f.amount;},'on',true);
add(7,'sky-horizon','Horizon band','Sky','A faint wave of light along the distant horizon.','atmosphere-glsl.ts / catalogue sky 6',sky(6));
add(8,'sky-deep','Deep wash','Sky','A deep, slow cloud field behind the particles.','atmosphere-glsl.ts / catalogue sky 7',sky(7));
add(9,'sky-organic','Organic haze','Sky','A soft field that grows around the globe.','body.ts / uOrganic',f=>f.u.uOrganic.value.set(f.amount,f.time));
add(10,'sky-void','Void / black hole','Sky','Dark space with a soft gravitational bend.','atmosphere-glsl.ts / uAtmosphere.z',f=>{f.u.uPrivateStage.value=1;f.u.uAtmosphere.value.z=f.amount;});
for(const [i,name] of ['rain','snow','downpour'].entries())add(20+i,'weather-'+name,name==='downpour'?'Downpour':name+' backdrop','Weather',name==='snow'?'Two depths of soft falling snow.':'Soft falling rain behind the globe.','atmosphere-glsl.ts / uBackdrop',f=>{f.u.uBackdrop.value.set(f.amount*(i===2?1:.6),.2,i===1?1:0,0);},i<2?'on':'available',i<2);
PARTICLE_STATES.forEach((name,i)=>add(30+i,'particle-'+name,name,'Particle states','The original '+name+' movement in the three-depth field.','points-main.ts / uParticleState '+i,f=>{f.legacy=true;f.u.uPrivateStage.value=1;f.u.uParticleState.value.set(i,i,1,f.age);},name==='burst'?'off':'available'));
TEXTURES.forEach((name,i)=>add(40+i,'texture-'+name,name,'Particle textures','The original '+name+' texture in the particle field.','points-main.ts / uAtmosphere.x '+i,f=>{f.legacy=true;f.u.uPrivateStage.value=1;f.u.uAtmosphere.value.x=i;if(i===0)sky(5)(f);else if(i<4)sky(i===1?2:i===2?4:3)(f);else if(i===5)sky(6)(f);else if(i===6)sky(7)(f);}));
add(50,'dust-depths','Three-depth dust','Legacy dust','The original dust at three parallax depths beneath GPU grains.','points-main.ts / uCullDustDensity',f=>{f.u.uCullDustDensity.value=Math.max(f.u.uCullDustDensity.value,f.amount);},'on',false);
WORLDS.forEach((name,i)=>add(60+i,'world-'+name,name,'GPU worlds','The '+name+' world with persistent particle momentum.','particle-runtime.ts / worldSection '+name,f=>{f.world=name;},'on',true));
SURFACE_LAYERS.forEach((name,i)=>add(70+i,'surface-'+name,name,'Surface layers',name==='feedback'?'Soft feedback-like noise on the globe, without frame history.':'A soft '+name+' layer on the existing globe.','surface-synth.ts / uSynth '+i,f=>{f.u.uSynth.value.set(i,.37,.7*f.amount,1);f.u.uSynthParams.value.set(1.5,.4,.3,0);}));
FACES.forEach((name,i)=>add(90+i,'face-'+name,name,'Faces','The original '+name+' globe face.','faces.ts / uFace '+i,f=>{f.u.uFaceEnabled.value=1;f.u.uFace.value.set(i,i,1,.75*f.amount);f.u.uFaceParams.value.set(2,1,.5,.5);f.u.uFaceMod.value.set(0,.3,0,.3);f.u.uFaceClock.value=f.time*.12;},name==='contours'?'off':'available'));
DEVICE_NAMES.slice(1).forEach((name,j)=>{const i=j+1;add(110+j,'device-'+name,name,'Devices','The original '+name+' device on the current world.','devices.ts / uDevice '+i,f=>{const u=f.u,a=f.amount;u.uDeviceEnabled.value=1;u.uDevice.value.set(i,a,i,0);u.uRainClock.value=f.time;u.uDeviceRain.value.set(i===1?-1:1,i===2?3.5:i===4?.06:1,i===4?3.5:1,i===4?1:0);if(i===2||i===4)u.uBackdrop.value.set(a,.2,i===4?1:0,0);if(i===5||i===6)u.uStorm.value.set(a,i===6?.8:0,0,f.time);if(i===7)u.uEclipse.value.x=a;if(i===8)u.uProgressionFlip.value=a;if(i===9)u.uRadius.value*=1+.5*a;if(i===10)u.uRadius.value*=1-.65*a;if(i===11){u.uFaceEnabled.value=1;u.uFace.value.set(10,10,1,.85*a);}});});
['ember','aurora','gold-rain'].forEach((name,i)=>add(130+i,'theme-'+name,name,'Theme washes','The original '+name+' colour wash.','themes.ts / uTheme '+(i+1),f=>{f.u.uTheme.value.set(i+1,f.amount,f.time,1);if(i===1)sky(4)(f);}));
add(140,'light-flares','Flares','Globe and light','Small, slow tongues of light on the limb.','body.ts / uFlareA',f=>{f.u.uFlare.value.set(1,1,1,1);f.u.uFlareA.value[0].set(f.age%12,12,1,.5);f.u.uFlareB.value[0].set(.5,0,0,0);},'on');
add(141,'light-eclipse','Eclipse','Globe and light','Soft shadow across the lit globe.','body.ts / uEclipse',f=>{f.u.uEclipse.value.set(f.amount,.6);},'on');
add(142,'light-ember','Ember glow','Globe and light','Warm light under the surface.','body.ts / uEmber',f=>{f.u.uEmber.value.set(f.amount,1,.5,0);},'on');
add(143,'light-moon','Moon glow','Globe and light','Grain and soft moonlight on the surface.','body.ts / uSurfaceMood',f=>{f.u.uSurfaceMood.value.w=f.amount;f.u.uFaceGlow.value.x=.7*f.amount;},'on');
add(144,'light-rim','Rim colour','Globe and light','Section and world colour along the limb.','body.ts / blendRimColour',f=>{f.u.uRimGain.value=Math.max(f.u.uRimGain.value,f.amount);},'on');
add(145,'light-colour','Colour moments','Globe and light','A section palette carried into the grains.','points-main.ts / uColourMoment',f=>{f.u.uColourMoment.value=f.amount;},'on');
add(150,'motion-camera','Camera drive','Motion','A slow shift that returns to the centred globe.','technique-runtime.ts / uCenter and uRadius',f=>{f.u.uCenter.value.x+=Math.sin(f.age*Math.PI/10)*.09*f.amount;},'moment',true);
add(151,'motion-rare','Rare camera','Motion','A gentle close view late in a track.','technique-runtime.ts / uRadius',f=>{f.u.uRadius.value*=1+.16*f.amount;},'moment',true);
add(152,'motion-outflow','Wave-field outflow','Motion','Soft waves spreading out through the dust.','weather-glsl.ts / uOutflow',f=>{for(const layer of [f.u.uOutflow.value,f.u.uOutflowB.value]){layer[0].set(1,8,.35,.3);layer[1].set(1,.3,.2,0);layer[2].set(.5,.4,.5,0);layer[3].set(1,1,f.amount,0);}});
REVEALS.slice(1).forEach((name,j)=>add(160+j,'reveal-'+name,name,'Reveals','A slow '+name.replaceAll('-',' ')+' growth at the current section.','reveal-runtime.ts / uReveal '+(j+1),f=>{f.reveal=j+1;}));
add(180,'ring-shockwave','Shockwave ring','Off for good reason','The old ring pulse, retained for explicit preview.','body.ts and points-main.ts / uShock',f=>{f.u.uShock.value.set(f.age%2.7,.3*f.amount,0,0);},'off');
add(181,'ring-debris','Debris rings','Off for good reason','The original tilted debris orbit, retained for preview.','points-main.ts / uRingAlpha',f=>{f.u.uRingAlpha.value=.3*f.amount;},'off');
add(182,'history-feedback','History feedback','Off for good reason','A faint trail in the sky, with the globe and title protected.','history-feedback.ts / uTechniqueHistory',f=>{f.u.uTechniqueHistory.value=.28*f.amount;},'off');
LIVING_FACES.forEach((face,i)=>add(200+i,face.id,face.name,'Faces',face.description+' Suggested for '+face.world+'.','living-face-glsl.ts / uWorldFace '+(i+1),f=>{f.u.uWorldFace.value.set(i+1,f.amount,f.time,0);}));
/** Codes are explicit, append-only disk IDs. Array order is presentation only. */
export const TECHNIQUES:readonly Technique[]=rows;
export const techniqueById=(id:string)=>TECHNIQUES.find(t=>t.id===id);
export const techniqueByCode=(code:number)=>TECHNIQUES.find(t=>t.code===code);
export const defaultTechniquePolicy=():Record<string,TechniqueChoice>=>Object.fromEntries(TECHNIQUES.map(t=>[t.id,{status:t.status,improv:t.improv}]));
