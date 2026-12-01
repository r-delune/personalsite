import {DataTexture,RGBAFormat,UnsignedByteType,LinearFilter} from 'three';
/** Seeded depth-eight branches rasterized as soft grains, with birth depth in green. */
export function branchingTexture(outside=false){
 const size=256,data=new Uint8Array(size*size*4);let seed=173;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 function grain(x:number,y:number,birth:number){const px=x*size,py=y*size;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const xx=Math.floor(px+i),yy=Math.floor(py+j);if(xx<0||yy<0||xx>=size||yy>=size)continue;const at=(yy*size+xx)*4,gain=Math.exp(-(i*i+j*j)*.7)*(.5+rand()*.5),v=Math.floor(gain*255);if(v>data[at]){data[at]=v;data[at+1]=Math.floor(birth*255);data[at+3]=255;}}}
 function branch(x:number,y:number,a:number,length:number,depth:number,step=0){if(!depth)return;const bx=x+Math.cos(a)*length,by=y+Math.sin(a)*length;
  for(let i=0;i<20;i++){const t=i/20;grain(x+(bx-x)*t+(rand()-.5)*.004,y+(by-y)*t+(rand()-.5)*.004,(step+t)/9);}
  const angle=.36+rand()*.25;branch(bx,by,a-angle,length*.73,depth-1,step+1);branch(bx,by,a+angle,length*.7,depth-1,step+1);
 }
 for(let k=0;k<5;k++){const a=k*Math.PI*2/5+.13;branch(.5+Math.cos(a)*(outside?.17:.48),.5+Math.sin(a)*(outside?.17:.48),a+(outside?0:Math.PI),outside?.1:.13,8);}
 const texture=new DataTexture(data,size,size,RGBAFormat,UnsignedByteType);texture.minFilter=texture.magFilter=LinearFilter;texture.needsUpdate=true;return texture;
}
