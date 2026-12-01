// Brian (1 Dec): never sudden. 70% of a change eases in over 2.5 s up to the locator, the rest settles over 4 s.
export const LOCATOR_LEAD = 2.5, LOCATOR_SETTLE = 4, LOCATOR_COMMIT = .7;
const smooth=(v:number)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
/** Persistent controls depend only on native time, including after a seek. */
export function locatorBlend(age:number,cut=false,settle=LOCATOR_SETTLE) {
  if(cut)return age>=0?1:0;
  return age<0?LOCATOR_COMMIT*smooth((age+LOCATOR_LEAD)/LOCATOR_LEAD):LOCATOR_COMMIT+(1-LOCATOR_COMMIT)*smooth(age/Math.max(.01,settle));
}
export function transitionIndex<T extends {at?:number;start?:number}>(rows:readonly T[],time:number,cut=false,key:'at'|'start'='at') {
  let index=-1;
  while(index+1<rows.length&&time>=(rows[index+1][key]??0)-(cut?0:LOCATOR_LEAD))index++;
  return index;
}
