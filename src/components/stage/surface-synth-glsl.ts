/** Soft patterns share the same field on the body and in the surrounding space. */
export const SURFACE_SYNTH_GLSL=/*glsl*/`
uniform vec4 uSynth,uSynthParams;
float synthHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float synthNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(synthHash(i),synthHash(i+vec3(1.,0.,0.)),f.x),mix(synthHash(i+vec3(0.,1.,0.)),synthHash(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(synthHash(i+vec3(0.,0.,1.)),synthHash(i+vec3(1.,0.,1.)),f.x),mix(synthHash(i+vec3(0.,1.,1.)),synthHash(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
float synthField(vec3 p,float time,float bass){
 float id=uSynth.x,seed=uSynth.y*.001;vec3 q=p*uSynthParams.x+seed;q.z+=time*.025;
 float warp=synthNoise(q*.7+vec3(0.,time*.008,0.));q+=uSynthParams.y*(warp-.5)*2.;
 float n=synthNoise(q),fine=synthNoise(q*2.1+warp);
 if(id<.5)return smoothstep(.1,.9,n*.7+fine*.3);
 if(id<1.5)return smoothstep(.1,.9,synthNoise(q+vec3(sin(time*.02+q.y),0.,bass*.1)));
 if(id<2.5){vec3 block=floor(q*3.)/3.;float a=synthNoise(block);return mix(a,n,.65);}
 if(id<3.5)return pow(smoothstep(.1,.9,n+fine*.2),2.);
 if(id<4.5)return .5+.25*sin(q.y*2.+warp*4.+time*.07)+fine*.2;
 if(id<5.5)return smoothstep(.2,.8,n*.6+fine*.4);
 if(id<6.5)return smoothstep(.22,.72,abs(n-.5)*2.+fine*.3);
 return .5+.5*sin(q.x*2.+warp*5.+fine*2.);
}
`;
