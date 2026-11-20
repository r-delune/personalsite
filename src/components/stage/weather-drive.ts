import { LINE_PRESETS, RAIN_PRESETS, weatherDefaults, weatherSettings } from './weather.ts';
import { colourRoles } from './look-pass.ts';
import { labRGB } from './surface-colour.ts';
import type { StageUniforms } from './scene.ts';
export const WEATHER_PALETTES:Record<string,readonly string[]>={
 'outhere':['#7d919e','#a6a18b'], 'roundy-dn':['#a0a0a0','#d0d0d0'],
 'sometimes-rain':['#c38a6f','#c98869'], 'sa-pa':['#7361d1','#7061d1'],
};
export function createWeatherDrive(){
 let settings=weatherDefaults(),clock=0,arrivalAt=-99,lastMarker=-1;
 let roles:number[][]|null=null;
 return {
  get settings(){return settings;},
  configure(input:unknown){settings=weatherSettings(input);const palette=WEATHER_PALETTES[settings.palette];const p=palette?colourRoles(palette,true):null;roles=p?[p.deep,p.body,p.key,p.air].map(labRGB):null;},
  tap(){if(clock-arrivalAt>=3)arrivalAt=clock;},
  frame(u:StageUniforms,dt:number,reduced:boolean,mobile:boolean,track:{time:number;playing:boolean;energy:number;low:number;mid:number;high:number;build:number;breakdown:boolean;marker:number;beat?:number}){
   const s=settings,real=s.drive==='track';
   if(real&&!reduced&&track.time<clock){arrivalAt=-99;lastMarker=-1;}
   if(!reduced)clock=real?track.time:clock+Math.min(.1,Math.max(0,dt));
   if(real&&track.marker!==lastMarker){if(track.marker>0&&clock-arrivalAt>=3)arrivalAt=clock;lastMarker=track.marker;}
   const time=reduced?0:clock,energy=reduced?.5:real?track.energy:s.energy,low=reduced?.5:real?track.low:s.low,high=reduced?.5:real?track.high:s.high;
   const build=reduced?0:real?Math.max(0,track.build):s.midBand*.4;
   const eventAge=time-arrivalAt,arrival=!reduced&&eventAge>=0&&eventAge<6?s.arrivalGain:0;
   const rain=Math.min(1,s.amount*(1+s.energyRain*energy+s.buildGain*build)*(real&&track.breakdown?.35:1));
   u.uOutflow.value[0].set(LINE_PRESETS.indexOf(s.line),s.density*(1+s.highFine*high*.3),s.width*(1+s.bassWidth*low)* (1-s.highFine*high*.4),s.scale);
   u.uOutflow.value[1].set(s.warp,s.evolve,s.flow*(1+s.energyFlow*energy+s.buildGain*build),s.pulse);
   u.uOutflow.value[2].set(s.bias,s.reach,s.chromatic,s.line==='interference'?s.second:0);
   u.uOutflow.value[3].set(s.glow,0,0,0);
   u.uRainLab.value[0].set(RAIN_PRESETS.indexOf(s.rain),rain,s.angle,s.gust);
   u.uRainLab.value[1].set(s.length*(1+low*.25),s.speed*(1-low*.3),s.far,s.mid);
   u.uRainLab.value[2].set(s.blur,s.near,s.lit,Math.round(s.drops));
   u.uRainLab.value[3].set(s.lightning,s.size,reduced?0:real?Math.max(0,Math.min(1,track.beat??0))*.12:0,0);
   u.uMistLab.value.set(Math.min(1,s.mist+(s.rain==='after-rain'?.65:0)+(real&&track.breakdown?s.breakMist:0)),0,mobile?1:0,0);
   u.uWeatherClock.value.set(time,energy,reduced?0:eventAge,arrival);
   if(roles)for(let i=0;i<4;i++)u.uLookRoles.value[i].fromArray(roles[i]);
   if(s.line==='exhale'){
    u.uEclipse.value.set(1,0);const light=u.uLightDir.value;light.z=-.85;light.normalize();
   }
  }
 };
}
