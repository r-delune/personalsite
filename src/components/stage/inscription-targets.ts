import { DataTexture, DataUtils, HalfFloatType, RGBAFormat, NearestFilter } from 'three';
import { inscriptionLines, inscriptionPlacement, sampleInscriptionTargets, type SkyRect } from './inscriptions.ts';

export interface PreparedInscription { texture:DataTexture; rect:SkyRect; count:number; text:string; fontSize?:number }
const idle=()=>new Promise<void>(resolve=>{
  if('requestIdleCallback' in window)window.requestIdleCallback(()=>resolve(),{timeout:500});else setTimeout(resolve,0);
});
export async function prepareInscription(text:string,view:SkyRect,obstacles:readonly SkyRect[],mobile:boolean,quality:number,seed:number,cohort?:number,options?:{subtitle?:string;centred?:boolean}):Promise<PreparedInscription|null> {
  const titleLines=inscriptionLines(text);if(!titleLines)return null;const lines=options?.subtitle?[...titleLines,...options.subtitle.split("\n")]:titleLines,factors=lines.map((_,i)=>i<titleLines.length?1:.62),units=factors.reduce((a,b)=>a+b,0);
  await idle();await document.fonts.load('400 32px "Geist Variable"');
  const minCap=mobile?14:18,minSize=minCap/.72;
  const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):document.createElement('canvas');
  const context=canvas.getContext('2d') as OffscreenCanvasRenderingContext2D|CanvasRenderingContext2D|null;if(!context)return null;
  context.font=`400 ${minSize}px "Geist Variable", sans-serif`;
  const minWidth=Math.max(...lines.map((line,i)=>context.measureText(line).width*factors[i]))*1.02+16,minHeight=minSize*1.35*units+16;
  // Prefer a right-hand region, with the full safe area as a narrow-screen fallback.
  const right={...view,x:view.x+view.width*.52,width:view.width*.48};
  const rect=options?.centred?inscriptionPlacement(view,obstacles,minWidth,minHeight):inscriptionPlacement(right,obstacles,minWidth,minHeight,false)??inscriptionPlacement(view,obstacles,minWidth,minHeight,false);if(!rect)return null;
  let fontSize=Math.min(mobile?30:42,(rect.width-16)/Math.max(...lines.map((line,i)=>context.measureText(line).width*factors[i]))*minSize/1.02,(rect.height-16)/(1.35*units));
  if(fontSize<minSize)return null;
  // Rasterize only the glyph bounds, not the entire free rectangle.
  const width=Math.ceil(Math.max(...lines.map((line,i)=>context.measureText(line).width*factors[i]))*fontSize/minSize*1.02+8),height=Math.ceil(fontSize*1.35*units+8);
  const scale=2;canvas.width=width*scale;canvas.height=height*scale;context.scale(scale,scale);context.font=`400 ${fontSize}px "Geist Variable", sans-serif`;context.fillStyle='white';context.textAlign=options?.centred?'left':'center';context.textBaseline='middle';
  if('letterSpacing' in context)context.letterSpacing=`${fontSize*.02}px`;
  let baseline=4;lines.forEach((line,i)=>{const size=fontSize*factors[i];context.font=`400 ${size}px "Geist Variable", sans-serif`;if('letterSpacing' in context)context.letterSpacing=`${size*.02}px`;context.fillText(line,options?.centred?4:width/2,baseline+size*1.35*.5);baseline+=size*1.35;});
  const count=Math.min(quality<=.5?2048:mobile?3072:6144,cohort??6144);
  const points=sampleInscriptionTargets(context.getImageData(0,0,width*scale,height*scale).data,width*scale,height*scale,count,seed);if(!points)return null;
  const tx=new Uint16Array(128*48*4);
  for(let i=0;i<points.length;i++)tx[i]=DataUtils.toHalfFloat(points[i]);
  const texture=new DataTexture(tx,128,48,RGBAFormat,HalfFloatType);texture.minFilter=texture.magFilter=NearestFilter;texture.needsUpdate=true;
  return {texture,count,text,fontSize,rect:{x:rect.x+(options?.centred?(rect.width-width)/2:rect.width-width),y:rect.y+(rect.height-height)/2,width,height}};
}
