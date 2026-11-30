/** One rendered camera. Inputs are targets; velocity survives every retarget. */
export class CameraAxis {
 value:number;velocity=0;
 constructor(value=0){this.value=value;}
 step(target:number,dt:number,seconds:number,speed:number){
  if(dt<=0)return this.value;
  const w=4.744/seconds,e=this.value-target,c=this.velocity+w*e,decay=Math.exp(-w*dt);
  let next=target+(e+c*dt)*decay,velocity=(this.velocity-w*c*dt)*decay;
  if((target-this.value)*(target-next)<0){next=target;velocity=0;}
  const limit=speed*dt;this.value+=Math.max(-limit,Math.min(limit,next-this.value));this.velocity=Math.max(-speed,Math.min(speed,velocity));return this.value;
 }
}
export interface CameraTarget {x:number;y:number;r:number;focus:number}
export interface CameraContext {item:string|null;section:number|string;critical:boolean;reduced:boolean;interactive:boolean;aspect:number}
export class CameraRig {
 readonly x:CameraAxis;readonly y:CameraAxis;readonly zoom:CameraAxis;readonly focus=new CameraAxis();
 readonly steerX=new CameraAxis();readonly steerY=new CameraAxis();
 readonly frame={x:0,y:0,r:1,focus:0,orbitX:0,orbitY:0,parallaxX:0,parallaxY:0,steerX:0,steerY:0};
 private goal={x:0,y:0,r:1,focus:0};private item:string|null=null;private key:number|string='';private observed=false;private held=false;
 private now=0;private lastMove=-Infinity;private lastDx=0;private lastDy=0;private lastDz=0;private seconds=6;private seekUntil=-Infinity;private seeking=false;
 private pointerX=0;private pointerY=0;private idle=Infinity;
 constructor(x=0,y=0,r=1){this.x=new CameraAxis(x);this.y=new CameraAxis(y);this.zoom=new CameraAxis(Math.log(Math.max(.02,r)));this.goal={x,y,r,focus:0};}
 seek(){this.seeking=true;this.seekUntil=this.now+2;}
 steer(x:number,y:number){x=Math.max(-1,Math.min(1,x));y=Math.max(-1,Math.min(1,y));if(Math.abs(x-this.pointerX)+Math.abs(y-this.pointerY)>.008)this.idle=0;this.pointerX=x;this.pointerY=y;}
 leave(){this.pointerX=this.pointerY=0;this.idle=Infinity;}
 step(target:CameraTarget,dt:number,context:CameraContext){
  dt=Math.max(0,Math.min(.1,dt));this.now+=dt;this.idle+=dt;
  // The first frame starts on its framing. Easing in from the shader's
  // placeholder centre read as a jump on every page load.
  if(!this.observed){this.x.value=target.x;this.y.value=target.y;this.zoom.value=Math.log(Math.max(.02,target.r));this.x.velocity=this.y.velocity=this.zoom.velocity=0;}
  // Entering the visuals from a page: reach the listening framing in about two seconds, not eight.
  if(this.observed&&this.item===null&&context.item!==null)this.seek();
  const changed=!this.observed||context.item!==this.item||context.section!==this.key,track=context.item!==this.item;
  if(changed||this.seeking){
   const dx=target.x-this.goal.x,dy=target.y-this.goal.y,dz=Math.log(Math.max(.02,target.r)/this.goal.r),age=this.now-this.lastMove;
   const reversal=dx*this.lastDx+dy*this.lastDy+dz*this.lastDz<-.0001;
   this.held=!track&&!this.seeking&&(context.critical||age<12||reversal&&age<20);
   if(!this.held){this.seconds=this.seeking?2:Math.abs(dz)>Math.log(1.3)?10:6;this.lastMove=this.now;this.lastDx=dx;this.lastDy=dy;this.lastDz=dz;}
   this.observed=true;this.item=context.item;this.key=context.section;this.seeking=false;
  }
  if(!this.held){this.goal.x=target.x;this.goal.y=target.y;this.goal.r=Math.max(.02,target.r);}this.goal.focus=target.focus;
  const seek=this.now<this.seekUntil;
  if(!context.reduced){this.x.step(this.goal.x,dt,seek?2:4,seek?.9:.18);this.y.step(this.goal.y,dt,seek?2:4,seek?.9:.18);this.zoom.step(Math.log(this.goal.r),dt,seek?2:this.seconds,seek?.75:.18);this.focus.step(this.goal.focus,dt,2,1);}
  const interactive=context.interactive&&!context.reduced,live=interactive&&this.idle<8;
  this.steerX.step(live?this.pointerX:0,dt,live?1.5:3,2);this.steerY.step(live?this.pointerY:0,dt,live?1.5:3,2);
  const sx=interactive?this.steerX.value:0,sy=interactive?this.steerY.value:0,f=this.frame;
  f.x=this.x.value-sx*.02*context.aspect;f.y=this.y.value+sy*.02;f.r=Math.exp(this.zoom.value);f.focus=this.focus.value;
  f.orbitX=sx*Math.PI/45;f.orbitY=sy*Math.PI/45;f.parallaxX=-sx*.02*context.aspect;f.parallaxY=sy*.02;f.steerX=sx;f.steerY=sy;return f;
 }
}
