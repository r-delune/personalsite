/** Plan 31: one policy shared by the album generator and saved-song renderer. */
export const LATE_LINE_TRACKS = ['Kohnut Charm','Roundy DN','Eve','AiMB','Sa Pa'] as const;
const VU_TITLES = ['Outhere','Kohnut Charm','Cloud Again','Sometimes Rain++','Roundy DN','Eve','Atlya','AiMB','Sa Pa'];
export function allowsLateLines(title:string){
  const name=title.trim().toLowerCase();
  return !VU_TITLES.some(t=>t.toLowerCase()===name)||LATE_LINE_TRACKS.some(t=>t.toLowerCase()===name);
}
type Section={start:number;end:number;rung?:number;energy?:number;break?:boolean};
/** Reveal starts at 55%; a full arrival after 40% must also have happened. */
export function lateLineGate(sections:Section[],duration:number){
  const arrival=sections.find(s=>s.start>=duration*.4&&(s.rung??0)>=4&&!s.break);
  return arrival?Math.max(duration*.55,arrival.start):Infinity;
}
const smooth=(n:number)=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n);};
/** Pure native-clock envelope. Seeks reconstruct the growth, never skip it. */
export function lateLineFrame(rows:{at:number;on:boolean}[],time:number,duration:number){
  const first=rows.findIndex(r=>r.on);
  const current=rows.findLastIndex(r=>r.at<=time);
  if(first<0||current<first||!rows[current].on)return {gain:0,density:3,reach:.08,speed:.2};
  const active=rows.slice(first,current+1).filter(r=>r.on).length-1;
  const total=Math.max(1,rows.slice(first).filter(r=>r.on).length-1);
  const arrival=smooth((time-rows[first].at)/16);
  const stage=active/total;
  const final=current===rows.length-1?smooth((time-rows[current].at)/16):0;
  return {
    gain:arrival*(.22+.78*stage)*(1-.4*final),
    density:3+(15*stage)*(1-.45*final),
    reach:.08+(.9*stage)*(1-.25*final),
    speed:(.2+.6*stage)*(1-.55*final),
  };
}
