import {settingsFromCard,type WeatherCard} from './weather-cards.ts';
import {locatorBlend,transitionIndex} from './section-transition.ts';
export type WeatherTimeline={at:number;value:WeatherCard|null;settings?:ReturnType<typeof settingsFromCard>}[];
const OFF=settingsFromCard(null);
export const prepareWeatherTimeline=(timeline:WeatherTimeline)=>timeline.map(w=>({...w,settings:settingsFromCard(w.value)}));
/** Seek-pure section transition. A missing section look means weather off. */
export function sampleWeatherTimeline(timeline:WeatherTimeline,time:number,settle=false){
 const index=transitionIndex(timeline,time,settle);
 const current=timeline[index],previous=index?timeline[index-1]:null;
 return {from:previous?.settings??(previous?settingsFromCard(previous.value):OFF),to:current?.settings??(current?settingsFromCard(current.value):OFF),mix:current?locatorBlend(time-current.at,settle):1,at:current?.at??null};
}
