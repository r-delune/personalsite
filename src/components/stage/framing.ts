/** A radius is half the diameter in screen-height NDC. */
export function boundedFraming(radius:number,x:number,y:number,aspect:number,listening:boolean){
 const r=Math.min(Math.max(.02,radius*.9),.62*Math.min(1,aspect));
 // The old browse centres assumed a much larger globe. After the radius cap,
 // those centres put the entire phone planet and its surrounding sky offscreen.
 if(!listening)return {r,x:Math.min(aspect-r*.55,Math.max(-aspect+r*.55,x)),y:Math.max(-.55,Math.min(.55,y))};
 // Leave a stable title column and keep the whole limb inside the viewport.
 return aspect<1?{r,x:0,y:.2}:{r,x:Math.max(aspect*.28,Math.min(aspect-r-.08,x)),y:Math.max(-.25,Math.min(.25,y))};
}
