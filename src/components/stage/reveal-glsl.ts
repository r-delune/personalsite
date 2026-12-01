/** Shared by the existing body and post passes; no fullscreen reveal pass. */
export const REVEAL_GLSL=`
uniform vec4 uReveal;
uniform sampler2D uRevealTrail;
uniform vec3 uRevealLow,uRevealMain,uRevealHigh;
vec3 revealRamp(float t){return t<.5?mix(uRevealLow,uRevealMain,t*2.):mix(uRevealMain,uRevealHigh,t*2.-1.);}
float revealInk(vec2 uv){
 vec2 t=texture2D(uRevealTrail,clamp(uv,vec2(.001),vec2(.999))).rg;
 if(uReveal.x>2.5&&uReveal.x<4.5)return t.r*smoothstep(t.g-.08,t.g+.04,uReveal.z);
 return 1.-exp(-t.r*1.4);
}
float revealFractal(vec2 uv,float pads,float bass,float mobile){
 vec2 z=uv*mix(1.7,.45,min(1.,uReveal.w/80.))*(1.+bass*.03);
 vec2 c=vec2(-.76+.018*sin(uReveal.w*.02),.18+.025*cos(uReveal.w*.017+pads*.1));
 float count=0.;
 for(int i=0;i<96;i++){if(mobile>.5&&i>=48)break;if(dot(z,z)>64.)break;z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;count+=1.;}
 float escape=count-log2(max(1.,log2(max(1.001,length(z)))));
 return smoothstep(.1,.9,.5+.5*sin(escape*.075));
}
`;
