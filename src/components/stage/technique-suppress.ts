import {techniqueByCode} from './techniques.ts';
import type {StageUniforms} from './scene.ts';
/** Off removes automatic contributions only. Explicit picks and Solo run afterward. */
export function suppressTechniques(u:StageUniforms,codes:readonly number[]){
 for(const code of codes){const t=techniqueByCode(code);if(!t)continue;
  if(code>=30&&code<=37){const id=code-30;if(u.uParticleState.value.x===id)u.uParticleState.value.x=2;if(u.uParticleState.value.y===id)u.uParticleState.value.y=2;}
  if(code>=90&&code<=100){const id=code-90;if(u.uFace.value.x===id)u.uFace.value.x=0;if(u.uFace.value.y===id)u.uFace.value.y=0;}
  if(code>=110&&code<=121){const id=code-109;if(u.uDevice.value.x===id)u.uDevice.value.y=0;if(u.uDevice.value.z===id)u.uDevice.value.w=0;if(id===7)u.uEclipse.value.x=0;if(id===8)u.uProgressionFlip.value=0;}
  if(code>=70&&code<=77&&u.uSynth.value.x===code-70)u.uSynth.value.w=0;
  if(code>=130&&code<=132&&u.uTheme.value.x===code-129)u.uTheme.value.y=0;
  if(code>=40&&code<=46&&u.uAtmosphere.value.x===code-40)u.uAtmosphere.value.x=7;
  switch(t.id){
   case 'sky-glints':if(u.uAtmosphere.value.x===4)u.uAtmosphere.value.x=7;break;
   case 'sky-mist':if(u.uAtmosphere.value.x===1)u.uAtmosphere.value.x=7;break;
   case 'sky-glow':if(u.uAtmosphere.value.x===3)u.uAtmosphere.value.x=7;break;
   case 'sky-aurora':if(u.uAtmosphere.value.x===2)u.uAtmosphere.value.x=7;break;
   case 'sky-organic':u.uOrganic.value.x=0;break;
   case 'sky-void':u.uAtmosphere.value.z=0;break;
   case 'weather-rain':if(u.uBackdrop.value.z<.5)u.uBackdrop.value.x=0;break;
   case 'weather-snow':if(u.uBackdrop.value.z>.5)u.uBackdrop.value.x=0;break;
   case 'light-flares':u.uFlare.value.w=0;break;
   case 'light-eclipse':u.uEclipse.value.set(0,0);break;
   case 'light-ember':u.uEmber.value.x=0;break;
   case 'light-moon':u.uSurfaceMood.value.w=0;u.uFaceGlow.value.x=0;break;
   case 'light-rim':u.uRimGain.value=0;break;
   case 'light-colour':u.uColourMoment.value=0;break;
   case 'dust-depths':u.uCullDustDensity.value=0;break;
   case 'motion-outflow':u.uOutflow.value[0].x=u.uOutflowB.value[0].x=0;break;
   case 'ring-shockwave':u.uShock.value.y=0;break;
   case 'ring-debris':u.uRingAlpha.value=0;break;
  }
 }
}
