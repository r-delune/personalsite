import {Mesh,Vector2,Vector3,type Scene,type PlaneGeometry,type ShaderMaterial} from 'three';
/** Intentional small Snow satellite, rendered behind the sole main globe with its same shader. */
export function createFarGlobe(scene:Scene,quad:PlaneGeometry,body:ShaderMaterial){
 const material=body.clone(),source=body.uniforms;
 material.uniforms={...source,uFarPlanet:{value:1},uFarMain:{value:new Vector3()},uCenter:{value:new Vector2()},uParallax:{value:new Vector2()},uRadius:{value:.1}};
 const mesh=new Mesh(quad,material);mesh.frustumCulled=false;mesh.renderOrder=1.5;mesh.visible=false;scene.add(mesh);
 return {update(){mesh.visible=source.uSnowWorld.value>.5;const r=source.uRadius.value;material.uniforms.uFarMain.value.set(source.uCenter.value.x+source.uParallax.value.x*.25,source.uCenter.value.y+source.uParallax.value.y*.25,r);material.uniforms.uParallax.value.copy(source.uParallax.value).multiplyScalar(.35);material.uniforms.uCenter.value.set(source.uCenter.value.x+r*.92,source.uCenter.value.y+r*.78);material.uniforms.uRadius.value=r*.18;},dispose(){scene.remove(mesh);material.dispose();}};
}
