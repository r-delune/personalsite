// CSS positions come from the GPU, never from a CPU shader mirror.
// Limit is in scene units/s², scaled by half the viewport height. The ordinary
// path allows 12 (orbit/curl/wobble). A .08s smoothstep strike can expand a
// far dust orbit by .12*5.525 and add .20 radial gust, times max wave 1.027.
// Bound its acceleration analytically, rather than fitting a pixel tolerance.
export const HIT_ACCELERATION=6*(.12*5.525+.20)*1.027/(.08*.08);
export function detectMotion(frames,{height=900,alphaFloor=.004,acceleration=12}={}) {
  const flags=[],velocityFlags=[],stalls=[],history=new Map();
  for(let f=0;f<frames.length;f++){
    const frame=frames[f],dt=frame.dt,p=frame.pixels;
    if(dt>.05)stalls.push({frame:f,dt});
    if(frame.interruption){history.clear();continue;}
    for(let id=0;id<p.length/4;id++){
      const x=p[id*4],y=p[id*4+1],a=p[id*4+2];
      if(a<=alphaFloor||!Number.isFinite(x+y)){history.delete(id);continue;}
      const old=history.get(id);
      if(old){
        const vx=(x-old.x)/dt,vy=(y-old.y)/dt;
        if(old.vx!==undefined){
          const residual=Math.hypot(x-old.x-old.vx*dt,y-old.y-old.vy*dt);
          const bound=Math.max(acceleration,frame.acceleration??0,frame.hit?HIT_ACCELERATION:0);
          const allowed=.5*bound*height/2*dt*(dt+old.dt);
          // Float readback precision, not an artist-selected pixel tolerance.
          const roundoff=32*2**-23*Math.max(1,Math.abs(x),Math.abs(y),Math.abs(old.x),Math.abs(old.y));
          const displacement=Math.hypot(x-old.x,y-old.y),allowedDisplacement=Math.hypot(old.vx,old.vy)*dt+allowed;
          if(displacement>allowedDisplacement+roundoff)flags.push({frame:f,id,dt,alpha:[old.a,a],displacement,residual,allowed,allowedDisplacement,stall:dt>.05});
          if(residual>allowed+roundoff)velocityFlags.push({frame:f,id,dt,residual,allowed,displacement,transport:frame.transport??'unknown'});
        }
        history.set(id,{x,y,a,vx,vy,dt});
      }else history.set(id,{x,y,a,dt});
    }
  }
  return {flags,velocityFlags,stalls,alphaFloor,acceleration,units:'CSS pixels; fixed camera; acceleration in half-height scene units/s²'};
}
