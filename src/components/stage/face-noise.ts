/** Simplex gradient noise with analytic spatial derivatives. Compact support
 * makes lattice boundaries continuous. Shared verbatim by body and points. */
export const FACE_NOISE_GLSL = /* glsl */ `
vec4 faceHash(vec4 p){
 p=fract(p*vec4(.1031,.1030,.0973,.1099));
 p+=dot(p,p.wzxy+33.33);
 return fract((p.xxyz+p.yzzw)*p.zywx)*2.-1.;
}
vec4 simplexKernel3D(vec3 p,float support){
 vec3 i=floor(p+dot(p,vec3(1./3.)));
 vec3 x=p-i+dot(i,vec3(1./6.));
 vec3 g=step(x.yzx,x),l=1.-g;
 vec3 a=min(g,l.zxy),b=max(g,l.zxy);
 vec4 sum=vec4(0.);
 for(int k=0;k<4;k++){
  vec3 c=k==0?vec3(0.):k==1?a:k==2?b:vec3(1.);
  vec3 v=x-c+float(k)/6.;
  vec3 grad=normalize(faceHash(vec4(i+c,17.)).xyz+vec3(.0001));
  float t=max(0.,support-dot(v,v)),d=dot(grad,v),t2=t*t,t3=t2*t;
  sum+=vec4(t2*t2*grad-8.*t3*d*v,t2*t2*d);
 }
 return sum*32.;
}
// Keep the original face field unchanged. Weather uses compact .5 support:
// unused simplex corners have reached zero before the stencil changes, so
// the derivative curl stays continuous at cell boundaries.
vec4 simplex3D(vec3 p){return simplexKernel3D(p,.6);}
vec4 particleNoise(vec3 p){return simplexKernel3D(p,.5)*2.;}
float simplex4D(vec4 p,out vec4 derivative){
 const float F=.30901699437494745,G=.1381966011250105;
 vec4 i=floor(p+dot(p,vec4(F))),x=p-i+dot(i,vec4(G));
 vec4 rank=vec4(0.);
 rank.x+=step(x.y,x.x)+step(x.z,x.x)+step(x.w,x.x);
 rank.y+=1.-step(x.y,x.x)+step(x.z,x.y)+step(x.w,x.y);
 rank.z+=1.-step(x.z,x.x)+1.-step(x.z,x.y)+step(x.w,x.z);
 rank.w+=3.-step(x.w,x.x)-step(x.w,x.y)-step(x.w,x.z);
 derivative=vec4(0.);float sum=0.;
 for(int k=0;k<5;k++){
  vec4 c=k==0?vec4(0.):k==4?vec4(1.):step(vec4(float(4-k)),rank);
  vec4 v=x-c+float(k)*G,grad=normalize(faceHash(i+c)+vec4(.0001));
  float t=max(0.,.6-dot(v,v)),d=dot(grad,v),t2=t*t,t3=t2*t;
  sum+=t2*t2*d;derivative+=t2*t2*grad-8.*t3*d*v;
 }
 derivative*=49.;return sum*49.;
}
float faceFbm(vec4 p,float octaves,float persistence,float lacunarity){
 float sum=0.,weight=.55;
 for(int k=0;k<3;k++){
  if(float(k)>=octaves)break;
  vec4 derivative;sum+=weight*simplex4D(p,derivative);
  p=p*lacunarity+vec4(7.1,3.7,11.3,2.9);weight*=persistence;
 }
 return sum;
}
float faceRidged(float n){return 1.-abs(n);}
float faceBillow(float n){return abs(n);}
float faceTurbulence(vec4 p,float octaves){return abs(faceFbm(p,octaves,.48,2.13));}
vec3 simplexCurl(vec3 p){
 vec3 a=simplex3D(p).xyz,b=simplex3D(p+vec3(19.1,7.3,3.7)).xyz;
 vec3 c=simplex3D(p+vec3(5.7,23.9,11.1)).xyz;
 return vec3(c.y-b.z,a.z-c.x,b.x-a.y)*.25;
}
`;
