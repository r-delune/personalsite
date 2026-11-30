/** A radius is half the diameter in screen-height NDC. */
export function boundedFraming(radius:number,x:number,y:number,aspect:number,listening:boolean){
 const r=Math.min(Math.max(.02,radius*.9),.62*Math.min(1,aspect));
 // The old browse centres assumed a much larger globe. After the radius cap,
 // those centres put the entire phone planet and its surrounding sky offscreen.
 if(!listening)return {r,x:Math.min(aspect-r*.55,Math.max(-aspect+r*.55,x)),y:Math.max(-.55,Math.min(.55,y))};
 // The globe lives in the middle while listening (Brian, 30 Nov). Poses may only lean it a little.
 return aspect<1?{r,x:0,y:.2}:{r,x:Math.max(-aspect*.08,Math.min(aspect*.08,x*.15)),y:Math.max(-.08,Math.min(.08,y*.3))};
}
