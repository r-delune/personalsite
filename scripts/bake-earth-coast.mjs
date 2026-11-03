// Preserve R land coverage; G is a sparse coastal-settlement weight (no city data).
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),sharp=createRequire(require.resolve('astro/package.json'))('sharp');
const file='public/textures/earth-land.png';
const {data,info}=await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject:true});
const {width:w,height:h,channels:c}=info,dist=new Float32Array(w*h).fill(1e4);
const land=i=>data[i*c]>127;
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!land(i)||!land(y*w+(x+1)%w)||!land(y*w+(x+w-1)%w)||!land(Math.max(0,y-1)*w+x)||!land(Math.min(h-1,y+1)*w+x))dist[i]=0;}
for(let pass=0;pass<12;pass++)for(let y=1;y<h-1;y++)for(let x=0;x<w;x++){const i=y*w+x;dist[i]=Math.min(dist[i],dist[y*w+(x+1)%w]+1,dist[y*w+(x+w-1)%w]+1,dist[i-w]+1,dist[i+w]+1);}
const output=Buffer.alloc(w*h*4);
for(let i=0;i<w*h;i++){output[i*4]=data[i*c];output[i*4+1]=land(i)?Math.round(255*Math.exp(-dist[i]/2.5)):0;output[i*4+2]=0;output[i*4+3]=255;}
await sharp(output,{raw:{width:w,height:h,channels:4}}).png().toFile('/tmp/earth-land-coast.png');
const {copyFile}=await import('node:fs/promises');await copyFile('/tmp/earth-land-coast.png',file);
console.log(`${w}x${h} RGBA: ${output.length} decoded bytes, no mipmaps`);
