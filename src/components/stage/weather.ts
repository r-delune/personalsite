/** Local weather lab contract. No song/storyboard selects these effects. */
export const LINE_PRESETS = ['off','exhale','wake','rivers','prism','interference'] as const;
export const RAIN_PRESETS = ['off','veil','weeping','falling-in','lens-drops','storm-wall','ash','after-rain'] as const;
export const WEATHER_CONTROLS = {
 density:[14,3,40,.5], width:[.0035,.0008,.015,.0001], scale:[1.8,.3,5,.1], warp:[.65,0,2,.05],
 evolve:[.12,0,.5,.01], flow:[.35,0,1,.01], pulse:[.35,.1,1,.01], bias:[2,1,8,1],
 reach:[1.5,.2,3,.05], chromatic:[.09,0,.3,.01], second:[.5,0,1,.01], glow:[.4,0,1,.01],
 amount:[.5,0,1,.01], angle:[.15,-1,1,.01], gust:[.25,0,1,.01], speed:[.6,.05,1,.01],
 length:[.5,.1,1,.01], far:[1,0,1,.01], mid:[.5,0,1,.01], near:[.25,0,1,.01],
 blur:[.4,0,1,.01], lit:[1,0,1,.01], drops:[5,1,9,1], size:[.6,.2,1,.01],
 lightning:[.12,0,.4,.01], mist:[0,0,1,.01], energy:[.5,0,1,.01], low:[.5,0,1,.01], midBand:[.5,0,1,.01], high:[.5,0,1,.01],
 bassWidth:[.35,0,1,.01], highFine:[.3,0,1,.01], energyRain:[.4,0,1,.01], energyFlow:[.3,0,1,.01], buildGain:[.3,0,1,.01], arrivalGain:[.4,0,1,.01], breakMist:[.3,0,1,.01],
} as const;
export type WeatherSettings = Record<keyof typeof WEATHER_CONTROLS,number> & {
 line:typeof LINE_PRESETS[number]; rain:typeof RAIN_PRESETS[number]; drive:'fake'|'track'; palette:string;
};
export function weatherDefaults():WeatherSettings {
 return {...Object.fromEntries(Object.entries(WEATHER_CONTROLS).map(([k,v])=>[k,v[0]])),line:'off',rain:'off',drive:'fake',palette:'outhere'} as WeatherSettings;
}
export function weatherSettings(input:unknown):WeatherSettings {
 const out=weatherDefaults();if(!input||typeof input!=='object')return out;
 const p=input as Record<string,unknown>;
 for(const [k,[,min,max]] of Object.entries(WEATHER_CONTROLS))if(typeof p[k]==='number'&&Number.isFinite(p[k]))(out as Record<string,unknown>)[k]=Math.max(min,Math.min(max,p[k] as number));
 if(LINE_PRESETS.includes(p.line as WeatherSettings['line']))out.line=p.line as WeatherSettings['line'];
 if(RAIN_PRESETS.includes(p.rain as WeatherSettings['rain']))out.rain=p.rain as WeatherSettings['rain'];
 if(p.drive==='track')out.drive='track';
 if(typeof p.palette==='string')out.palette=p.palette;
 return out;
}

/** An explicit preset restores that effect's visibility controls; it preserves
 * the other effect, palette and music-drive settings. */
export function selectWeatherPreset(current:WeatherSettings,group:'line'|'rain',preset:string):WeatherSettings {
 const allowed=group==='line'?LINE_PRESETS:RAIN_PRESETS;
 if(!(allowed as readonly string[]).includes(preset))return current;
 const next={...current},defaults=weatherDefaults();
 const keys: (keyof typeof WEATHER_CONTROLS)[]=group==='line'
  ? ['density','width','scale','warp','evolve','flow','pulse','bias','reach','chromatic','second','glow']
  : ['amount','angle','gust','speed','length','far','mid','near','blur','lit','drops','size','lightning'];
 if(preset!=='off')for(const key of keys)next[key]=defaults[key];
 return weatherSettings({...next,[group]:preset});
}
