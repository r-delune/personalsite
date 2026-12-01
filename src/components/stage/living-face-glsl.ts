/** Optional family paint. Existing faces, relief and the grain shell remain intact. */
export const LIVING_FACE_GLSL=/*glsl*/`
uniform vec4 uWorldFace; // family, amount, native time, signature
uniform float uWorldFaceBass;
uniform vec3 uWorldFaceLow,uWorldFaceMain,uWorldFaceHigh;
float livingFbm(vec3 p){
 float sum=0.,amp=.57;
 for(int j=0;j<3;j++){if(uMobile>.5&&j==2)break;sum+=amp*terrainNoise(p);p=p*2.03+vec3(3.7,7.1,2.9);amp*=.48;}
 return sum;
}
vec3 livingFacePaint(vec3 normal,vec3 light){
 float family=uWorldFace.x,clock=uWorldFace.z,sig=uWorldFace.w;
 float latitude=asin(clamp(normal.y,-1.,1.));
 float diff=family>2.5&&family<3.5?.6:.12;
 float spin=uSpin+uCameraOrbit.x+clock*.025*(1.+diff*sin(3.*latitude));
 // A bounded signature shear returns to the ordinary motion over six seconds.
 spin+=sig*.35*sin(latitude*3.+clock*.08);
 vec3 p=normal;float tilt=.38+uCameraOrbit.y;p.yz=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*p.yz;p.xz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p.xz;
 float warpNoise=terrainNoise(p*2.+vec3(clock*.012,-clock*.009,clock*.007));
 float warp=family>3.5&&family<4.5?.08:family>2.5&&family<3.5?.38:.22;
 p+=sin(p.yzx*2.8+warpNoise*3.+clock*.015)*warp;
 float scale=family>3.5&&family<4.5?1.4:family>1.5&&family<2.5?5.:3.;
 if(family>2.5&&family<3.5)p.y*=2.6;
 float field=livingFbm(p*scale),pattern=field;
 if(family>2.5&&family<3.5)pattern=.5+.3*sin(latitude*9.+field*5.+clock*.035)+.2*(field-.5);
 if(family>4.5)pattern=pow(1.-abs(field*2.-1.),3.);
 // Contrast changes around the centre of the field, never an exposure pulse.
 float contrast=1.+.15*(2.*clamp(uWorldFaceBass,0.,1.)-1.);
 pattern=clamp((pattern-.5)*contrast+.5,0.,1.);
 if(family<1.5)pattern=mix(pattern,smoothstep(.35,.8,pattern),sig*.45);
 float day=smoothstep(-.16,.22,dot(normal,light));
 float lighting=mix(.06,1.,day);
 vec3 colour=mix(uWorldFaceLow,uWorldFaceMain,smoothstep(.1,.8,pattern));
 colour=mix(colour,uWorldFaceHigh,smoothstep(.65,.95,pattern)*.2);
 vec3 paint=colour*(.055+.1*pattern)*lighting;
 vec3 halfLight=normalize(light+vec3(0.,0.,1.));
 float reflection=pow(max(0.,dot(normal,halfLight)),family>3.5&&family<4.5?9.:22.);
 if(family>1.5&&family<2.5)paint+=uWorldFaceHigh*reflection*smoothstep(.55,.9,field)*.035*day*(1.+sig*.5);
 if(family>3.5&&family<4.5)paint+=uWorldFaceHigh*reflection*.018*day;
 if(family>4.5)paint+=uWorldFaceMain*pattern*.025*(1.+sig*.5)*mix(.06,1.,day);
 return paint;
}
`;
