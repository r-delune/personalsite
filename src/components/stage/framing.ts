/** A radius is half the diameter in screen-height NDC. */
export function boundedFraming(radius:number,x:number,y:number,aspect:number,listening:boolean){
 const r=Math.min(Math.max(.02,radius*.9),.62*Math.min(1,aspect));
 if(!listening)return {r,x,y};
 // Leave a stable title column and keep the whole limb inside the viewport.
 return aspect<1?{r,x:0,y:.2}:{r,x:Math.max(aspect*.28,Math.min(aspect-r-.08,x)),y:Math.max(-.25,Math.min(.25,y))};
}
