export const TITLE_TRAVEL_SECONDS=2.7;
export function titleTravel(age:number,assembly:number,hold:number,reduced=false){if(reduced)return 1;const t=Math.max(0,Math.min(1,(age-assembly-hold)/TITLE_TRAVEL_SECONDS));return t*t*t*(10+t*(-15+6*t));}
