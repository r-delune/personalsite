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
 const result=structuredClone(story);delete result.weather;delete (result as T & {weatherPacked?:unknown}).weatherPacked;delete (result as T & {faceScore?:unknown}).faceScore;for(const section of result.sections){delete (section as {weather?:unknown}).weather;for(const key of ['backlight','wind','rays'])delete (section as Record<string,unknown>)[key];if(typeof (section as {rain?:unknown}).rain==='object')delete (section as {rain?:unknown}).rain;}return result;
}
const WEATHER_KEYS=Object.keys(WEATHER_CONTROLS) as (keyof typeof WEATHER_CONTROLS)[];
/** Compact private transport; authoring keeps readable named fields. */
export function packWeather(rows:{at:number;value:WeatherCard|null}[]):number[][]{
 return rows.map(({at,value})=>[at,LINE_PRESETS.indexOf(value?.lines??'off'),RAIN_PRESETS.indexOf(value?.rain??'off'),value?.mist?1:0,...Object.entries(value?.overrides??{}).flatMap(([k,v])=>[WEATHER_KEYS.indexOf(k as keyof typeof WEATHER_CONTROLS),v as number])]);
}
export function unpackWeather(rows:number[][]):{at:number;value:WeatherCard}[]{
 return rows.map(row=>{const overrides:WeatherCard['overrides']={};for(let i=4;i<row.length;i+=2)overrides[WEATHER_KEYS[row[i]]]=row[i+1];return {at:row[0],value:{look:null,lines:LINE_PRESETS[row[1]],rain:RAIN_PRESETS[row[2]],mist:row[3]===1,overrides}};});
}
export function validPackedWeather(rows:unknown):rows is number[][]{
 return Array.isArray(rows)&&rows.length<=64&&rows.every((r,i)=>Array.isArray(r)&&r.length>=4&&r.length%2===0&&r.every(Number.isFinite)&&r[0]>=0&&(i===0||r[0]>rows[i-1][0])&&Number.isInteger(r[1])&&r[1]>=0&&r[1]<LINE_PRESETS.length&&Number.isInteger(r[2])&&r[2]>=0&&r[2]<RAIN_PRESETS.length&&[0,1].includes(r[3])&&r.filter((_,j)=>j>=4&&j%2===0).every(k=>Number.isInteger(k)&&k>=0&&k<WEATHER_KEYS.length))&&unpackWeather(rows).every(r=>validWeatherCard(r.value));
}
