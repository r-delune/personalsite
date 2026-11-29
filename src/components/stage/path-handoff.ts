/** A transport/data interruption relocates paths only on a zero-contribution
 * frame. The opaque body remains present. Normal playback never enters this. */
const smooth=(x:number)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
export class PathHandoff {
  active=false;
  holdOld=false;
  alpha=1;
  progress=1;
  private age=0;
  private elapsed=0;
  private start=1;
  cut(){this.active=false;this.holdOld=false;this.alpha=1;this.progress=1;}
  request(){this.start=this.alpha;this.age=0;this.elapsed=0;this.progress=0;this.active=true;this.holdOld=true;}
  step(dt:number){
    if(!this.active)return;
    this.age+=Math.max(0,dt);
    this.elapsed+=Math.max(0,dt);this.progress=smooth(this.elapsed/.5);
    if(this.holdOld){
      this.alpha=this.start*(1-smooth(this.age/.25));
      // Hold an exact zero for one rendered sample, even after a long stall.
      if(this.alpha===0){this.holdOld=false;this.age=0;}
    }else{
      this.alpha=smooth(this.age/.25);
      if(this.age>=.25){this.alpha=1;this.active=false;}
    }
  }
}
