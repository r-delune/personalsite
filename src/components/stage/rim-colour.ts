const LUMA=[.2126,.7152,.0722] as const;
export const rimLuminance=(rgb:readonly number[])=>rgb.reduce((sum,c,i)=>sum+c*LUMA[i],0);
/** Colour changes without increasing or dimming the existing rim's linear luminance. */
export function blendRimColour(rim:readonly number[],section:readonly number[],share=.5){
 const colour=rim.map((v,i)=>v*(1-share)+section[i]*share),gain=rimLuminance(rim)/Math.max(1e-8,rimLuminance(colour));return colour.map(v=>v*gain);
}
export const RIM_COLOUR_GLSL=`
vec3 blendRimColour(vec3 rim,vec3 section){
 vec3 colour=mix(rim,section,.5),luma=vec3(${LUMA.join(',')});
 return colour*dot(rim,luma)/max(1e-8,dot(colour,luma));
}
`;
