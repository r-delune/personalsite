/** A drag beginning in the panel must not dismiss it on release outside. */
export function outsidePanel(point: {x:number;y:number}, panel: {left:number;top:number;right:number;bottom:number}) {
  return point.x<panel.left||point.x>panel.right||point.y<panel.top||point.y>panel.bottom;
}
export function backdropDismiss(start:{x:number;y:number}|null,end:{x:number;y:number},panel:{left:number;top:number;right:number;bottom:number}) {
  return !!start&&outsidePanel(start,panel)&&outsidePanel(end,panel)&&Math.hypot(end.x-start.x,end.y-start.y)<8;
}
