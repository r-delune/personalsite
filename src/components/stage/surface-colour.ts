// OKLab uses D65 linear sRGB; distances here are on the 0..100 scale.
export type Lab = readonly [number,number,number];
const linear=(v:number)=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const srgb=(v:number)=>v<=.0031308?12.92*v:1.055*Math.max(0,v)**(1/2.4)-.055;
export function toLab(hex:string):Lab {
 const rgb=[1,3,5].map(i=>linear(parseInt(hex.slice(i,i+2),16)/255)),[r,g,b]=rgb;
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
}
export function labRGB([L,a,b]:Lab) {
 const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
 return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];
}
export const deltaE=(a:Lab,b:Lab)=>100*Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export function companions(palette:readonly string[]) {
 const labs=palette.map(toLab);
 return labs.map(source=>{
  const chroma=Math.hypot(source[1],source[2]),h=Math.atan2(source[2],source[1]);
  for(const degrees of [180,150,-150]) for(const darken of [0,.04,.079]) {
   const angle=h+degrees*Math.PI/180;let c=chroma;
   let lab:Lab=[source[0]-darken,c*Math.cos(angle),c*Math.sin(angle)];
   for(let i=0;i<32&&labRGB(lab).some(v=>v<0||v>1);i++){c*=.94;lab=[source[0]-darken,c*Math.cos(angle),c*Math.sin(angle)];}
   const hex='#'+labRGB(lab).map(v=>Math.round(Math.max(0,Math.min(1,srgb(v)))*255).toString(16).padStart(2,'0')).join('');
   const actual=toLab(hex);
   if(labs.every(p=>deltaE(actual,p)>=20)&&Math.hypot(actual[1],actual[2])<=chroma+.001&&Math.abs(actual[0]-source[0])<=.08)return hex;
  }
  // Neutral or low-chroma covers may have no valid companion. Keep them neutral.
  return null;
 });
}
export function earthTones(palette:readonly string[]) {
 const ranked=palette.map(hex=>({hex,warm:toLab(hex)[2]})).sort((a,b)=>a.warm-b.warm);
 return [ranked[0].hex,ranked.at(-1)!.hex];
}
