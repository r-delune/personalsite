/** Reset private visual channels after an AV handoff, without muting the rim/music bus. */
export function applyCalmStage(u: {
  uPrivateStage: {value:number};
  uParticleState: {value:{set(x:number,y:number,z:number,w:number):unknown}};
  uBackdrop: {value:{set(x:number,y:number,z:number,w:number):unknown}};
  uAtmosphere: {value:{set(x:number,y:number,z:number,w:number):unknown}};
}) {
  u.uPrivateStage.value=0;
  u.uParticleState.value.set(0,0,0,0);
  u.uBackdrop.value.set(0,0,0,0);
  u.uAtmosphere.value.set(0,0,0,0);
}
