import {weatherSettings,weatherDefaults,LINE_PRESETS,RAIN_PRESETS,WEATHER_CONTROLS,type WeatherSettings} from './weather.ts';
export interface WeatherCard {look:string|null;lines:WeatherSettings['line'];rain:WeatherSettings['rain'];mist:boolean;overrides:Partial<Record<keyof typeof WEATHER_CONTROLS,number>>}
export function validWeatherCard(value:unknown):value is WeatherCard {
 const v=value as WeatherCard;return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>['look','lines','rain','mist','overrides'].includes(k))&&(v.look===null||typeof v.look==='string'&&v.look.length<=80)&&LINE_PRESETS.includes(v.lines)&&RAIN_PRESETS.includes(v.rain)&&typeof v.mist==='boolean'&&!!v.overrides&&typeof v.overrides==='object'&&!Array.isArray(v.overrides)&&Object.entries(v.overrides).every(([k,n])=>k in WEATHER_CONTROLS&&typeof n==='number'&&Number.isFinite(n)&&n>=WEATHER_CONTROLS[k as keyof typeof WEATHER_CONTROLS][1]&&n<=WEATHER_CONTROLS[k as keyof typeof WEATHER_CONTROLS][2]);
}
export function cardFromWeather(settings:WeatherSettings,look:string|null=null):WeatherCard {
 const defaults=weatherDefaults(),overrides:WeatherCard['overrides']={};for(const k of Object.keys(WEATHER_CONTROLS) as (keyof typeof WEATHER_CONTROLS)[])if(settings[k]!==defaults[k])overrides[k]=settings[k];
 return {look,lines:settings.line,rain:settings.rain,mist:settings.mist>0,overrides};
}
export function settingsFromCard(card:WeatherCard|null|undefined):WeatherSettings {
 return weatherSettings({...weatherDefaults(),...card?.overrides,line:card?.lines??'off',rain:card?.rain??'off',mist:card?.mist?(card.overrides.mist??.5):0,drive:'track',palette:'track'});
}
export const weatherBadge=(w:WeatherCard|null|undefined)=>w?[w.lines!=='off'?w.lines:null,w.rain!=='off'?w.rain:null,w.mist?'mist':null].filter(Boolean).join(' + ')||'Weather off':'';
/** Dev payloads are separate from production compilation. */
export function stripWeather<T extends {sections:object[];weather?:unknown}>(story:T):T {
 const result=structuredClone(story);delete result.weather;for(const section of result.sections)delete (section as {weather?:unknown}).weather;return result;
}
