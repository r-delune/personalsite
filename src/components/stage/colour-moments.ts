/** Applied once at story load, including held palettes on protected cards.
 * Keep this pure module free of Three.js: storyboard validation also loads it
 * from the player's small startup graph. */
const linear=(v:number)=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const srgb=(v:number)=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
export function momentPalette(palette:[string,string],kind:number):[string,string]{
 if(!kind)return palette;
 return palette.map((hex,i)=>{const target=kind===1?(i?'#f2c49a':'#d9825e'):'#e5edf2',mix=kind===1?.55:.22;let out='#';for(let channel=0;channel<3;channel++){const at=1+channel*2,a=linear(parseInt(hex.slice(at,at+2),16)/255),b=linear(parseInt(target.slice(at,at+2),16)/255);out+=Math.round(srgb(a+(b-a)*mix)*255).toString(16).padStart(2,'0');}return out;}) as [string,string];
}
