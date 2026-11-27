import {WEATHER_GLSL,WEATHER_BODY,WEATHER_COMPOSITE,WEATHER_FRONT} from './weather-glsl.ts';
const alternate=(source:string)=>source.replace('waveNoise(d,0.)','waveNoise(d,1.)').replace('waveNoiseFar(d,0.)','waveNoiseFar(d,1.)').replace(/\buOutflow\b/g,'uOutflowB').replace(/\buRainLab\b/g,'uRainLabB').replace(/\buMistLab\b/g,'uMistLabB').replace(/\b(wetLinesLayer|wetLines|wetRain|wetStreak|wetMist)\b/g,'$1B');
export const WEATHER_TRANSITION_GLSL=WEATHER_GLSL+'\nuniform vec4 uOutflowB[4],uRainLabB[4],uMistLabB;\nuniform float uWeatherMix;\n'+alternate(WEATHER_GLSL.slice(WEATHER_GLSL.indexOf('vec3 wetLines')));
export const WEATHER_TRANSITION_BODY=`
 if(uWeatherMix<.999){${WEATHER_BODY.replaceAll('col+=weather','col+=weather*(1.-uWeatherMix)').replaceAll('opacity=1.;','opacity=mix(opacity,1.,1.-uWeatherMix);')}}
 if(uWeatherMix>.001){${alternate(WEATHER_BODY).replaceAll('col+=weather','col+=weather*uWeatherMix').replaceAll('opacity=1.;','opacity=mix(opacity,1.,uWeatherMix);')}}
`;
export const WEATHER_TRANSITION_COMPOSITE=WEATHER_COMPOSITE+alternate(WEATHER_COMPOSITE).replace(/\bweatherUV\b/g,'weatherUVB').replace(/\bweatherRim\b/g,'weatherRimB')+'\nweatherUV=mix(weatherUV,weatherUVB,uWeatherMix);weatherRim=mix(weatherRim,weatherRimB,uWeatherMix);\n';
const front=WEATHER_FRONT.replace(' c+=uLookRoles[3]*weatherRim;','');
export const WEATHER_TRANSITION_FRONT=`
 vec3 weatherA=c,weatherB=c;
 if(uWeatherMix<.999){vec3 c=weatherA;${front}weatherA=c;}
 if(uWeatherMix>.001){vec3 c=weatherB;${alternate(front)}weatherB=c;}
 c=mix(weatherA,weatherB,uWeatherMix)+uLookRoles[3]*weatherRim;
`;
