import test from 'node:test';
import assert from 'node:assert/strict';
import {weatherSettings,weatherDefaults,selectWeatherPreset} from '../src/components/stage/weather.ts';
import {createWeatherDrive} from '../src/components/stage/weather-drive.ts';
import {validWeatherPreset,weatherLocal} from '../src/lab/weather-server.mjs';
import {Vector2,Vector3,Vector4} from 'three';
import type {StageUniforms} from '../src/components/stage/scene.ts';
const uniforms=()=>({uOutflow:{value:Array.from({length:4},()=>new Vector4())},uRainLab:{value:Array.from({length:4},()=>new Vector4())},uMistLab:{value:new Vector4()},uWeatherClock:{value:new Vector4()},uLookRoles:{value:Array.from({length:4},()=>new Vector3())},uEclipse:{value:new Vector2()},uLightDir:{value:new Vector3(.2,.4,.8)}} as StageUniforms);
const track={time:10,playing:true,energy:1,low:1,mid:1,high:1,build:1,breakdown:false,marker:0,beat:1};
test('weather inputs reject invalid values and preserve only supported presets',()=>{
 const s=weatherSettings({width:Infinity,amount:8,drops:-3,rain:'unknown',line:'exhale',speed:NaN});assert.equal(s.width,weatherDefaults().width);assert.equal(s.amount,1);assert.equal(s.drops,1);assert.equal(s.rain,'off');assert.equal(s.line,'exhale');
 assert(validWeatherPreset({name:'Veil',settings:weatherDefaults()}));assert(!validWeatherPreset({name:'',settings:weatherDefaults()}));assert(!validWeatherPreset({name:'Veil',settings:{...weatherDefaults(),lightning:4}}));
});
test('reduced weather freezes clocks and transient drive despite elapsed time and beats',()=>{
 const d=createWeatherDrive(),u=uniforms();d.configure({line:'exhale',rain:'storm-wall',drive:'track'});d.frame(u,.1,true,false,track);const before=[...u.uWeatherClock.value.toArray(),...u.uOutflow.value.flatMap(v=>v.toArray()),...u.uRainLab.value.flatMap(v=>v.toArray())];d.tap();d.frame(u,100,true,false,{...track,time:150,energy:0,low:0,high:0});assert.deepEqual([...u.uWeatherClock.value.toArray(),...u.uOutflow.value.flatMap(v=>v.toArray()),...u.uRainLab.value.flatMap(v=>v.toArray())],before);
});
test('music drive bounds rain, freezes at native paused time and sets the phone tier',()=>{
 const d=createWeatherDrive(),u=uniforms();d.configure({line:'exhale',rain:'veil',drive:'track',amount:1});d.frame(u,.1,false,true,track);assert.equal(u.uRainLab.value[0].y,1);assert.equal(u.uRainLab.value[3].z,.12);assert.equal(u.uMistLab.value.z,1);assert.equal(u.uEclipse.value.x,1);assert(u.uLightDir.value.z<0);const t=u.uWeatherClock.value.x;d.frame(u,1,false,true,{...track,playing:false});assert.equal(u.uWeatherClock.value.x,t);
});
test('weather page and saves require direct loopback, without forwarding',()=>{
 const req={headers:{host:'127.0.0.1:4357'},socket:{remoteAddress:'127.0.0.1'}};assert(weatherLocal(req));for(const headers of [{host:'device.ts.net'},{host:req.headers.host,'x-forwarded-for':'127.0.0.1'},{host:req.headers.host,'x-phone-gateway':'1'}])assert(!weatherLocal({...req,headers}));assert(!weatherLocal({...req,socket:{remoteAddress:'100.64.0.1'}}));
});

test('backward track seeks clear a future arrival and reconstruct the current marker once',()=>{
 const d=createWeatherDrive(),u=uniforms();d.configure({line:'exhale',drive:'track'});
 d.frame(u,.1,false,false,{...track,time:20,marker:1});d.frame(u,.1,false,false,{...track,time:21,marker:1});assert.equal(u.uWeatherClock.value.z,1);
 d.frame(u,.1,false,false,{...track,time:2,marker:1});assert.equal(u.uWeatherClock.value.z,0);assert(u.uWeatherClock.value.w>0);
 d.frame(u,.1,false,false,{...track,time:3,marker:1});assert.equal(u.uWeatherClock.value.z,1);
});

test('choosing a preset restores a muted effect without resetting the other effect or drive',()=>{
 const muted={...weatherDefaults(),line:'prism' as const,amount:0,far:0,mid:0,near:0,width:.01,drive:'track' as const,palette:'sa-pa'};
 const rain=selectWeatherPreset(muted,'rain','veil');assert(rain.amount>0&&rain.far>0);assert.equal(rain.line,'prism');assert.equal(rain.width,.01);assert.equal(rain.drive,'track');assert.equal(rain.palette,'sa-pa');
 const lines=selectWeatherPreset(rain,'line','exhale');assert.equal(lines.width,weatherDefaults().width);assert.equal(lines.rain,'veil');assert.equal(lines.drive,'track');
 assert.equal(selectWeatherPreset(lines,'rain','off').rain,'off');
});
