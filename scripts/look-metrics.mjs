// Provides look metrics tooling.
import {createRequire} from 'node:module';
import {toLab,deltaE} from '../src/components/stage/surface-colour.ts';
const req=createRequire(import.meta.url);export const sharp=createRequire(req.resolve('astro/package.json'))('sharp');
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const LUT=Float64Array.from({length:256},(_,i)=>linear(i/255));
const lab=(r,g,b)=>{const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];};
export async function lookMetrics(buffer,disc,palette){
 // Exposure statistics use EVERY final tonemapped pixel (no thumbnail averaging).
 const full=await sharp(buffer).removeAlpha().raw().toBuffer(),hist=new Uint32Array(65536);let fullSum=0,fullHighlights=0;
 for(let i=0;i<full.length;i+=3){const y=.2126*LUT[full[i]]+.7152*LUT[full[i+1]]+.0722*LUT[full[i+2]];fullSum+=y;hist[Math.min(65535,Math.floor(y*65535))]++;if(y>.85)fullHighlights++;}
 const pixels=full.length/3,percentile=q=>{let n=0;for(let i=0;i<65536;i++){n+=hist[i];if(n>=q*pixels)return i/65535;}return 1;};
 // Region/colour/FFT metrics use a disclosed <=1280px image for bounded cost.
 const {data,info}=await sharp(buffer).resize({width:1280,withoutEnlargement:true}).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const original=await sharp(buffer).metadata(),scale=info.width/original.width,cohort=palette.map(toLab),ys=[],angular=new Float64Array(256),counts=new Uint32Array(256),regions={disc:{n:0,y:0,a:0,b:0},annulus:{n:0,y:0,a:0,b:0}};
 const cx=disc.x*scale,cy=disc.y*scale,radius=disc.r*scale;let highlights=0,accent=0,sum=0;
 for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
  const i=(y*info.width+x)*3,r=linear(data[i]/255),g=linear(data[i+1]/255),b=linear(data[i+2]/255),Y=.2126*r+.7152*g+.0722*b,L=lab(r,g,b);ys.push(Y);sum+=Y;if(Y>.85)highlights++;
  if(cohort.some(p=>deltaE(p,L)<=12))accent++;
  const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy)/radius,k=d<1?'disc':d>=1.6&&d<=2.4?'annulus':null;
  if(k){const a=regions[k];a.n++;a.y+=Y;a.a+=L[1];a.b+=L[2];}
  if(d>=1&&d<=1.25){const a=Math.min(255,Math.floor((Math.atan2(dy,dx)+Math.PI)/(2*Math.PI)*256));angular[a]+=Y;counts[a]++;}
 }
 ys.sort((a,b)=>a-b);for(let i=0;i<256;i++)angular[i]/=Math.max(1,counts[i]);
 let fft1016=0,total=0;const harmonics=[];for(let k=1;k<=64;k++){let re=0,im=0;for(let j=0;j<256;j++){re+=angular[j]*Math.cos(2*Math.PI*k*j/256);im-=angular[j]*Math.sin(2*Math.PI*k*j/256);}const power=(re*re+im*im)/(256*256);harmonics.push(power);total+=power;if(k>=10&&k<=16)fft1016+=power;}
 for(const a of Object.values(regions)){a.mean=a.y/Math.max(1,a.n);a.chroma=Math.hypot(a.a,a.b)/Math.max(1,a.n);a.hue=Math.atan2(a.b,a.a)*180/Math.PI;}
 const hue=Math.abs(regions.disc.hue-regions.annulus.hue);return{mean:fullSum/pixels,p50:percentile(.5),p95:percentile(.95),p995:percentile(.995),shareAbove085:fullHighlights/pixels,accentShare:accent/ys.length,figureGround:regions.disc.mean/Math.max(1e-8,regions.annulus.mean),regions,hueDifference:Math.min(hue,360-hue),chromaDifference:Math.abs(regions.disc.chroma-regions.annulus.chroma),limb:{energy1016:fft1016,fraction:fft1016/Math.max(1e-12,total),harmonics,coveredBins:counts.filter(n=>n>0).length},sampling:{exposurePixels:pixels,percentileResolution:1/65535,width:info.width,height:info.height,disc}};
}
export async function contactSheet(cells,path,{columns=3,tileWidth=480}={}){
 const tileHeight=300,parts=[];
 for(let i=0;i<cells.length;i++){
  const label=cells[i].label.replace(/[<>&]/g,'');const img=await sharp(cells[i].path).resize(tileWidth,tileHeight-36,{fit:'contain',background:'#08090b'}).png().toBuffer();
  parts.push({input:img,left:(i%columns)*tileWidth,top:Math.floor(i/columns)*tileHeight});
  parts.push({input:Buffer.from(`<svg width="${tileWidth}" height="36"><rect width="100%" height="100%" fill="#14171d"/><text x="10" y="23" fill="#ddd" font-family="sans-serif" font-size="13">${label}</text></svg>`),left:(i%columns)*tileWidth,top:Math.floor(i/columns)*tileHeight+tileHeight-36});
 }
 await sharp({create:{width:columns*tileWidth,height:Math.ceil(cells.length/columns)*tileHeight,channels:3,background:'#08090b'}}).composite(parts).png().toFile(path);
}
