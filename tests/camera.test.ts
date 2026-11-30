import test from 'node:test';import assert from 'node:assert/strict';import {CameraRig,CameraAxis} from '../src/components/stage/camera.ts';
const context={item:'a',section:0,critical:false,reduced:false,interactive:false,aspect:1.6};
test('camera retains velocity when interrupted and never exceeds normal per-frame limits',()=>{const rig=new CameraRig(0,0,.7),target={x:.5,y:-.4,r:1.5,focus:1};let previous=rig.frame.r;for(let i=0;i<1800;i++){if(i===200){target.r=.8;context.section=1;}const f=rig.step(target,1/60,context);if(i)assert.ok(Math.abs(Math.log(f.r/previous))<=.00301);previous=f.r;}assert.ok(Math.abs(rig.frame.r-1.5)<.001);const axis=new CameraAxis();axis.step(1,.1,6,1);const v=axis.velocity;axis.step(2,.01,6,1);assert.ok(v>0&&axis.velocity>v);});
test('short sections and immediate reversals hold framing; seeking retargets with velocity',()=>{const r=new CameraRig(0,0,1),a={x:0,y:0,r:1,focus:0};r.step(a,.01,{...context,section:0});for(let i=0;i<60;i++)r.step(a,1/60,{...context,section:0});for(let i=0;i<60;i++)r.step({...a,r:2},1/60,{...context,section:1});assert.equal(r.frame.r,1);r.seek();for(let i=0;i<120;i++)r.step({...a,r:1.5},1/60,{...context,section:1});assert.ok(r.frame.r>1.45);});
test('pointer steering is bounded, settles, expires, and disables under reduced motion',()=>{const r=new CameraRig(),t={x:0,y:0,r:1,focus:0},c={...context,interactive:true};r.steer(1,-1);for(let i=0;i<180;i++)r.step(t,1/60,c);assert.ok(r.frame.orbitX<=Math.PI/45&&r.frame.orbitX>.06);for(let i=0;i<900;i++)r.step(t,1/60,c);assert.ok(Math.abs(r.frame.orbitX)<.001);r.steer(1,1);r.step(t,1,{...c,reduced:true});assert.equal(r.frame.orbitX,0);});

test('the first frame starts on its framing instead of easing in from the placeholder centre',()=>{
 const rig=new CameraRig(1,-1,.62);
 const f=rig.step({x:.2,y:.1,r:.5,focus:0},1/60,{item:null,section:'/',critical:false,reduced:false,interactive:false,aspect:1.6});
 assert.ok(Math.abs(f.x-.2)<1e-9&&Math.abs(f.y-.1)<1e-9&&Math.abs(f.r-.5)<1e-9);
});
