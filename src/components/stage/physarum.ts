import {gpuCost} from './gpu-cost.ts';
import {Scene,Camera,Mesh,Points,BufferGeometry,BufferAttribute,ShaderMaterial,WebGLRenderTarget,HalfFloatType,RGBAFormat,LinearFilter,NearestFilter,NoBlending,AdditiveBlending,Vector2,Color,type WebGLRenderer} from 'three';
import {detectParticleSupport,withRendererState} from './particles/index.ts';
const vertex='void main(){gl_Position=vec4(position.xy,0.,1.);}';
const agent=`precision highp float;uniform sampler2D agents,trail;uniform vec2 size;uniform float dt,init,time;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float sense(vec2 p,float a){return texture2D(trail,fract(p+vec2(cos(a),sin(a))*.014)).r;}
void main(){vec2 uv=gl_FragCoord.xy/size;vec4 a=texture2D(agents,uv);
 if(init>.5){a=vec4(hash(uv),hash(uv+2.),hash(uv+4.)*6.283,hash(uv+8.));}
 float f=sense(a.xy,a.z),l=sense(a.xy,a.z+.5),r=sense(a.xy,a.z-.5);
 if(l>f&&l>r)a.z+=dt*2.7;else if(r>f&&r>l)a.z-=dt*2.7;else if(f<l&&f<r)a.z+=(hash(uv+floor(time*2.))-.5)*dt*5.;
 a.xy=fract(a.xy+vec2(cos(a.z),sin(a.z))*dt*(.03+.02*a.w));gl_FragColor=a;}`;
const diffuse=`precision highp float;uniform sampler2D trail;uniform vec2 size;uniform float dt;
void main(){vec2 uv=gl_FragCoord.xy/size,p=1./size;float t=texture2D(trail,uv).r*4.;
 t+=texture2D(trail,uv+vec2(p.x,0)).r+texture2D(trail,uv-vec2(p.x,0)).r+texture2D(trail,uv+vec2(0,p.y)).r+texture2D(trail,uv-vec2(0,p.y)).r;
 gl_FragColor=vec4(t/8.*exp(-dt*.5),0.,0.,1.);}`;
const depositVertex=`uniform sampler2D agents;attribute vec2 particleUv;void main(){vec2 p=texture2D(agents,particleUv).xy;gl_Position=vec4(p*2.-1.,0.,1.);gl_PointSize=2.5;}`;
const depositFragment=`uniform float dt,pulse;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*3.)*(1.-smoothstep(.6,1.,r));gl_FragColor=vec4(vec3(a*.06*dt*30.*(1.+pulse*.12)),1.);}`;
/** Float-texture agents sense, turn and deposit into a quarter-resolution diffuse/decay map. */
export function createPhysarum(renderer:WebGLRenderer,width:number,height:number,phone=false){
 if(!detectParticleSupport(renderer).supported)return null;
 const side=phone?16:32,w=Math.max(1,Math.ceil(width/4)),h=Math.max(1,Math.ceil(height/4));
 const target=(x:number,y:number,linear=false)=>new WebGLRenderTarget(x,y,{type:HalfFloatType,format:RGBAFormat,minFilter:linear?LinearFilter:NearestFilter,magFilter:linear?LinearFilter:NearestFilter,depthBuffer:false,stencilBuffer:false});
 const agents=[target(side,side),target(side,side)],trails=[target(w,h,true),target(w,h,true)],camera=new Camera(),quad=new BufferGeometry();
 quad.setAttribute('position',new BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
 const au={agents:{value:agents[0].texture},trail:{value:trails[0].texture},size:{value:new Vector2(side,side)},dt:{value:0},init:{value:1},time:{value:0}},du={trail:{value:trails[0].texture},size:{value:new Vector2(w,h)},dt:{value:0}},pu={agents:{value:agents[0].texture},dt:{value:0},pulse:{value:0}};
 const material=(fragmentShader:string,uniforms:Record<string,{value:unknown}>)=>new ShaderMaterial({vertexShader:vertex,fragmentShader,uniforms,depthTest:false,depthWrite:false,blending:NoBlending,toneMapped:false});
 const am=material(agent,au),dm=material(diffuse,du),agentScene=new Scene(),diffuseScene=new Scene(),depositScene=new Scene();
 const agentQuad=new Mesh(quad,am),diffuseQuad=new Mesh(quad,dm);agentQuad.frustumCulled=diffuseQuad.frustumCulled=false;agentScene.add(agentQuad);diffuseScene.add(diffuseQuad);
 const points=new BufferGeometry(),uv=new Float32Array(side*side*2);for(let i=0;i<side*side;i++){uv[i*2]=(i%side+.5)/side;uv[i*2+1]=(Math.floor(i/side)+.5)/side;}
 points.setAttribute('particleUv',new BufferAttribute(uv,2));points.setAttribute('position',new BufferAttribute(new Float32Array(side*side*3),3));
 const pm=new ShaderMaterial({vertexShader:depositVertex,fragmentShader:depositFragment,uniforms:pu,depthTest:false,depthWrite:false,transparent:true,blending:AdditiveBlending,toneMapped:false}),grains=new Points(points,pm);grains.frustumCulled=false;depositScene.add(grains);
 const cost=import.meta.env.DEV?gpuCost(renderer):null;
 let ai=0,ti=0,last=-1,passes=0;
 function draw(scene:Scene,t:WebGLRenderTarget){renderer.setRenderTarget(t);renderer.setViewport(0,0,t.width,t.height);renderer.setScissorTest(false);renderer.render(scene,camera);passes++;}
 function reset(time:number){const colour=renderer.getClearColor(new Color()),alpha=renderer.getClearAlpha();renderer.setClearColor(0,0);for(const t of trails){renderer.setRenderTarget(t);renderer.clear();}renderer.setClearColor(colour,alpha);ai=ti=0;au.init.value=1;au.dt.value=0;au.time.value=time;au.agents.value=agents[0].texture;draw(agentScene,agents[1]);ai=1;au.init.value=0;}
 function step(time:number,dt:number,pulse:number){au.agents.value=agents[ai].texture;au.trail.value=trails[ti].texture;au.dt.value=dt;au.time.value=time;draw(agentScene,agents[1-ai]);ai=1-ai;
  du.trail.value=trails[ti].texture;du.dt.value=dt;draw(diffuseScene,trails[1-ti]);ti=1-ti;
  pu.agents.value=agents[ai].texture;pu.dt.value=dt;pu.pulse.value=pulse;draw(depositScene,trails[ti]);
 }
 return {width:w,height:h,async probe(){
   if(!import.meta.env.DEV)return [];
   const gl=renderer.getContext() as WebGL2RenderingContext,ext=renderer.extensions.get('EXT_disjoint_timer_query_webgl2') as {TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number}|null;
   if(!ext)return [];const values:number[]=[];
   try{withRendererState(renderer,()=>{step(Math.max(0,last)+1/30,1/30,0);step(Math.max(0,last)+2/30,1/30,0);});for(let round=0;round<8;round++){
    const query=gl.createQuery();if(!query)continue;
    withRendererState(renderer,()=>{gl.beginQuery(ext.TIME_ELAPSED_EXT,query);try{for(let batch=0;batch<8;batch++)step(Math.max(0,last)+(batch+1)/30,1/30,0);}finally{gl.endQuery(ext.TIME_ELAPSED_EXT);}});
    gl.flush();const began=performance.now();while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)&&performance.now()-began<2000)await new Promise(r=>setTimeout(r,16));
    if(gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(ext.GPU_DISJOINT_EXT))values.push(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6/8);gl.deleteQuery(query);
   }}finally{last=-1;}
   return values;
  },cost:()=>cost?.stats(),update(time:number,pulse:(time:number)=>number){
  passes=0;const continuous=last>=0&&time>=last&&time-last<=.25;
  if(continuous&&time-last<1/30-1e-8)return trails[ti].texture;
  withRendererState(renderer,()=>{
   if(!continuous){last=Math.max(0,time-2);reset(last);}
   const n=Math.floor((time-last+1e-8)*30),work=()=>{for(let i=1;i<=n;i++){const t=last+i/30;step(t,1/30,pulse(t));}last+=n/30;};
   if(continuous&&cost)cost.run(work);else work();
  });return trails[ti].texture;},passes:()=>passes,dispose(){cost?.dispose();agents.forEach(t=>t.dispose());trails.forEach(t=>t.dispose());quad.dispose();points.dispose();am.dispose();dm.dispose();pm.dispose();}};
}
