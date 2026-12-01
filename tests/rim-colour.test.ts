import {test} from 'node:test';import assert from 'node:assert/strict';import {blendRimColour,rimLuminance} from '../src/components/stage/rim-colour.ts';
test('world/section rim blending changes colour while retaining the existing linear brightness',()=>{
 for(const a of [[.8,.1,.02],[.01,.3,.9],[0,0,0],[.2,.2,.2]])for(const b of [[.1,.2,.9],[.9,.05,.02],[0,0,0]]){const c=blendRimColour(a,b);assert(c.every(v=>Number.isFinite(v)&&v>=0));assert(Math.abs(rimLuminance(a)-rimLuminance(c))<1e-9);}
 assert.notDeepEqual(blendRimColour([.8,.1,.02],[.01,.1,.9]),[.8,.1,.02]);
});
