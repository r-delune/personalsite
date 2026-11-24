import {settingsFromCard,type WeatherCard} from './weather-cards.ts';
export type WeatherTimeline={at:number;value:WeatherCard|null;settings?:ReturnType<typeof settingsFromCard>}[];
const OFF=settingsFromCard(null);
export const prepareWeatherTimeline=(timeline:WeatherTimeline)=>timeline.map(w=>({...w,settings:settingsFromCard(w.value)}));
/** Seek-pure section transition. A missing section look means weather off. */
export function sampleWeatherTimeline(timeline:WeatherTimeline,time:number,settle=false){
 let index=0;while(index+1<timeline.length&&time>=timeline[index+1].at)index++;
 const current=timeline[index],previous=index?timeline[index-1]:null;
 if(current&&time<current.at)return {from:OFF,to:OFF,mix:1};
 const f=settle?1:current?Math.max(0,Math.min(1,(time-current.at)/4)):1;
 return {from:previous?.settings??(previous?settingsFromCard(previous.value):OFF),to:current?.settings??(current?settingsFromCard(current.value):OFF),mix:f*f*(3-2*f)};
}
