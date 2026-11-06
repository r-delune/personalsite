import { BufferAttribute, BufferGeometry, FloatType, NoBlending, OrthographicCamera, Points, Scene, ShaderMaterial, WebGLRenderTarget, type WebGLRenderer } from 'three';
import type { StageUniforms } from './scene.ts';

/** Opt-in GPU instrumentation: execute the production vertex source unchanged,
 * then rasterize one float texel per ID. Never a CPU trajectory simulation. */
export function createMotionReadback(renderer:WebGLRenderer,vertex:string,u:StageUniforms,main:BufferGeometry,far:BufferGeometry,keepHiddenPositions=false) {
  // A camera-reference sample must retain offscreen/zero-coverage coordinates.
  // Actual visibility always comes from the untouched production sample.
  if(keepHiddenPositions)vertex=vertex.replace(/if\(coverage<\.0005\)\s*\{hide\(\);return;\}/g,'').replace('if(alpha<.0005) {hide();return;}','');
  if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('Continuity readback requires EXT_color_buffer_float');
  const selected:{geometry:BufferGeometry;index:number;kind:number}[]=[];
  for(let kind=0;kind<5;kind++){
    const geometry=kind===1?far:main,seeds=geometry.getAttribute('aSeed'),indices:number[]=[];
    for(let i=0;i<seeds.count;i++)if(seeds.getW(i)===kind)indices.push(i);
    // Stratify across the exact cohort selector, including fractional edges.
    indices.sort((a,b)=>seeds.getZ(a)-seeds.getZ(b));
    for(let j=0;j<400;j++)selected.push({geometry,index:indices[Math.floor((j+.5)*indices.length/400)],kind});
  }
  const count=selected.length,geometry=new BufferGeometry();
  for(const name of ['position','aSeed','aOrder','aInscription']){
    const size=main.getAttribute(name).itemSize,data=new Float32Array(count*size);
    selected.forEach((s,i)=>{const source=s.geometry.getAttribute(name);for(let k=0;k<size;k++)data[i*size+k]=source.array[s.index*size+k];});
    geometry.setAttribute(name,new BufferAttribute(data,size));
  }
  geometry.setAttribute('aProbe',new BufferAttribute(Float32Array.from({length:count},(_,i)=>i),1));
  const material=new ShaderMaterial({uniforms:u,blending:NoBlending,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`attribute float aProbe; varying vec4 vReadback;\n${vertex.replace('void main(){','void productionParticle(){')}\n
void main(){
  vAlpha=0.; productionParticle();
  vec2 screen=vec2((gl_Position.x*.5+.5)*uViewport.x,(.5-gl_Position.y*.5)*uViewport.y);
  float a=0.;
  if(vAlpha>0.){
    float core=1.-smoothstep(vShape.x-vShape.y,vShape.x+vShape.y,0.);
    a=vAlpha*(core*(1.-vShape.z)+vShape.z);
  }
  if(abs(gl_Position.x)>1.||abs(gl_Position.y)>1.||aOrder>${'uReadbackQuality'})a=0.;
  vReadback=vec4(screen,a,dot(vColor,vec3(.2126,.7152,.0722)));
  gl_Position=vec4((aProbe+.5)/${count}. *2.-1.,0.,0.,1.); gl_PointSize=1.;
}`.replace('uniform float uAspect','uniform float uReadbackQuality;\nuniform float uAspect'),
    fragmentShader:'varying vec4 vReadback; void main(){gl_FragColor=vReadback;}'
  });
  material.uniforms={...u,uReadbackQuality:{value:1}};
  const scene=new Scene(),points=new Points(geometry,material);points.frustumCulled=false;scene.add(points);
  const camera=new OrthographicCamera(-1,1,1,-1,0,1),target=new WebGLRenderTarget(count,1,{type:FloatType,depthBuffer:false});
  const pixels=new Float32Array(count*4);
  const ids=selected.map((s,i)=>({id:i,kind:s.kind,index:s.index,seed:Array.from(geometry.getAttribute('aSeed').array.slice(i*4,i*4+3)),inscription:geometry.getAttribute('aInscription').getX(i)}));
  return {
    ids,
    read(quality:number){
      material.uniforms.uReadbackQuality.value=quality;
      const previous=renderer.getRenderTarget(),clear=renderer.autoClear;renderer.autoClear=true;
      renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,count,1,pixels);
      renderer.setRenderTarget(previous);renderer.autoClear=clear;
      return pixels;
    },
    dispose(){geometry.dispose();material.dispose();target.dispose();}
  };
}
