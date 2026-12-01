/** Explicit fullscreen improvs are available for songs; idle entry remains authored-AV only. */
export function canManualVisuals(item:{kind?:string;src?:string;experience?:string}|undefined|null){
  return !!item&&(item.experience==='audiovisual'||item.kind==='track'&&!!item.src);
}
