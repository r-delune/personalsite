/** Readiness belongs to a play, not a frame. A missed entrance never pops in. */
export class EarthLoadGate {
 private skipped=new Set<number>();
 private late=new Set<number>();
 readySince=-1;
 reset(lateSection=-1){this.skipped.clear();this.late.clear();if(lateSection>=0)this.late.add(lateSection);this.readySince=-1;}
 sample(section:number,start:number,t:number,ready:boolean,now:number) {
  if(!ready){if(t>=start&&!this.late.has(section))this.skipped.add(section);return 0;}
  if(this.readySince<0)this.readySince=now;
  if(this.skipped.has(section))return 0;
  return this.late.has(section)?Math.max(0,Math.min(1,(now-this.readySince)/1.5)):1;
 }
}
