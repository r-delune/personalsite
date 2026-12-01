import {WebGLRenderTarget,UnsignedByteType,type WebGLRenderer,type Scene,type Camera,type ShaderMaterial} from 'three';
/** Explicit opt-in only. Allocate lazily, reset on seek, never feed back titles. */
export function createHistoryFeedback(renderer:WebGLRenderer,post:Scene,camera:Camera,material:ShaderMaterial){
 let read:WebGLRenderTarget|null=null,write:WebGLRenderTarget|null=null,ready=false,last=-1,seed=-1;
 return {draw(amount:number,time:number,key:number,width:number,height:number){
  material.uniforms.uHistoryMix.value=0;
  if(amount<=0){ready=false;return;}
  const w=Math.max(1,Math.round(width/4)),h=Math.max(1,Math.round(height/4));
  if(!read){read=new WebGLRenderTarget(w,h,{type:UnsignedByteType,depthBuffer:false});write=read.clone();}
  if(read.width!==w||read.height!==h){read.setSize(w,h);write!.setSize(w,h);ready=false;}
  if(time<last||time-last>.25||key!==seed)ready=false;
  material.uniforms.tHistory.value=read.texture;material.uniforms.uHistoryMix.value=ready?amount:0;
  renderer.setRenderTarget(write);renderer.render(post,camera);renderer.setRenderTarget(null);
  const next=read;read=write;write=next;ready=true;last=time;seed=key;
 },dispose(){read?.dispose();write?.dispose();}};
}
