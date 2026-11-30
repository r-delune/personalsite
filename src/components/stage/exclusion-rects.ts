/** Fit text protection to the GPU slots without turning overflow into a page mask. */
export function stageExclusionRects(rects:readonly {left:number;top:number;right:number;bottom:number}[],width:number,height:number,limit:number){
 const out:Array<{left:number;top:number;right:number;bottom:number}>=[];
 for(const r of rects){
  const clipped={left:Math.max(0,r.left),top:Math.max(0,r.top),right:Math.min(width,r.right),bottom:Math.min(height,r.bottom)};
  const area=(clipped.right-clipped.left)*(clipped.bottom-clipped.top);
  if(clipped.right<=clipped.left||clipped.bottom<=clipped.top||area>width*height*.5)continue;
  out.push(clipped);if(out.length===limit)break;
 }
 return out;
}
