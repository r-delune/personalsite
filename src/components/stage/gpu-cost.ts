import type {WebGLRenderer} from 'three';
/** Asynchronous disjoint-safe timer for work outside the scene's existing frame query. */
export function gpuCost(renderer:WebGLRenderer){
 const gl=renderer.getContext() as WebGL2RenderingContext,ext=renderer.extensions.get('EXT_disjoint_timer_query_webgl2') as {TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number}|null;
 let pending:WebGLQuery|null=null,frame=0;const samples:number[]=[];
 return {run<T>(work:()=>T):T{
  if(!ext)return work();
  if(pending&&gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE)){
   if(!gl.getParameter(ext.GPU_DISJOINT_EXT)){samples.push(gl.getQueryParameter(pending,gl.QUERY_RESULT)/1e6);if(samples.length>128)samples.shift();}
   gl.deleteQuery(pending);pending=null;
  }
  let measuring=false;if(!pending&&++frame%8===0&&!gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){pending=gl.createQuery();if(pending){gl.beginQuery(ext.TIME_ELAPSED_EXT,pending);measuring=true;}}
  try{return work();}finally{if(measuring)gl.endQuery(ext.TIME_ELAPSED_EXT);}
 },stats(){const values=[...samples].sort((a,b)=>a-b);return {samples:values.length,median:values.length?values[Math.floor(values.length*.5)]:null,p95:values.length?values[Math.min(values.length-1,Math.floor(values.length*.95))]:null};},dispose(){if(pending)gl.deleteQuery(pending);pending=null;}};
}
