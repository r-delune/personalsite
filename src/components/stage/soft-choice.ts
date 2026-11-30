/** Discrete shaders change only at zero contribution; each side fades for >=3 s. */
export class SoftChoice {
 key='';pending='';gain=1;out=false;
 step(key:string,dt:number,seconds=3){
  if(!this.key){this.key=key;return this;}
  if(key!==this.key){this.pending=key;this.out=true;}
  if(this.out){this.gain=Math.max(0,this.gain-Math.max(0,dt)/seconds);if(this.gain===0){this.key=this.pending;this.out=false;}}
  else this.gain=Math.min(1,this.gain+Math.max(0,dt)/seconds);
  return this;
 }
}
