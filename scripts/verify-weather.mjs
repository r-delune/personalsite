// Verifies weather.
import {readFile,writeFile,unlink,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {weatherDefaults} from '../src/components/stage/weather.ts';
const out=process.env.WEATHER_OUT||`artifacts/weather/verification-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});
const presetFile='inputs/weather-presets.json',before=existsSync(presetFile)?await readFile(presetFile):null,baselineFile='src/components/stage/weather-baseline.tmp.ts';
const report={checks:[],errors:[],baseline:'Supplied weather-off scene snapshot, with concurrent non-weather edits held equal. Seeded same-renderer comparisons include a baseline repeat control. Exact shader-source equality is required; byte-exact pixel equality is reported, not assumed.'};
if(!process.env.WEATHER_BASELINE)throw Error('Set WEATHER_BASELINE to the pre-change scene.ts saved with the evidence.');
const browser=await launchVisualBrowser();
try{
 const context=await browser.newContext(),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));await page.routeWebSocket('**',s=>s.close());
 await page.goto(`${labUrl}/lab/weather?look=1&debug=1&quality=1`);await page.waitForFunction(()=>window.__sky?.controller);
 await page.selectOption('#lines','wake');await page.fill('#preset-name','__weather_verification__');await page.click('#save');await page.waitForFunction(()=>document.getElementById('weather-status').textContent.startsWith('Saved'));
 const data=JSON.parse(await readFile(presetFile,'utf8'));if(!data.presets.some(p=>p.name==='__weather_verification__'&&p.settings.line==='wake'))throw Error('Save did not persist');
 await page.reload();await page.waitForFunction(()=>document.querySelectorAll('#saved option').length>1);await page.selectOption('#saved',{label:'__weather_verification__'});if(await page.inputValue('#lines')!=='wake')throw Error('Load did not restore state');report.checks.push({check:'preset save, reload and restore',passed:true});
 for(const [path,headers] of [['/lab/weather',{'x-phone-gateway':'1'}],['/lab/weather',{'x-forwarded-for':'100.64.0.1'}],['/__lab/weather-presets',{'x-forwarded-host':'device.ts.net'}]]){const r=await context.request.get(labUrl+path,{headers});if(r.status()!==403)throw Error(`Privacy gate ${path}: ${r.status()}`);report.checks.push({check:path,headers,status:r.status()});}
 const bad=await context.request.post(labUrl+'/__lab/weather-presets',{headers:{Origin:'https://example.invalid'},data:{name:'bad',settings:weatherDefaults()}});if(bad.status()!==403)throw Error('Cross-origin save accepted');report.checks.push({check:'cross-origin save rejected',status:bad.status()});
 await page.goto(`${labUrl}/lab/weather?phone=1&debug=1&quality=1`);await page.waitForFunction(()=>window.__sky?.controller);const tier=await page.evaluate(()=>({width:document.querySelector('canvas').width,mobile:window.__sky.controller.inspect().uniforms.uMobile}));if(tier.mobile!==1||tier.width>585)throw Error('Phone tier not applied');report.checks.push({check:'phone preview uses mobile tier',...tier});
 const baseline=await readFile(process.env.WEATHER_BASELINE,'utf8');await writeFile(baselineFile,baseline);await writeFile(`${out}/baseline-scene.ts`,baseline);
 // Start a separate plain page. No runtime loop races with the comparison renderer.
 await page.goto(labUrl+'/');
 const pixels=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/.vite/deps/three.js'),current=await import('/src/components/stage/scene.ts'),baseline=await import('/src/components/stage/weather-baseline.tmp.ts');
  const canvas=document.createElement('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.autoClear=false;
  const results=[];
  for(const mobile of [false,true])for(const look of [0,1]){
   const frames=[],sources=[];let activeSources=[];const compile=renderer.compileAsync.bind(renderer);renderer.compileAsync=async(scene,camera)=>{scene.traverse(o=>{if(o.material)activeSources.push(o.material.vertexShader+o.material.fragmentShader);});return compile(scene,camera);};
   for(const module of [baseline,current,baseline]){
    activeSources=[];
    const built=module.buildScene(renderer,{mobile,seed:26});built.setSize(mobile?390:1280,mobile?844:720,1);built.setQuality(1);built.setBloom(!mobile);const u=built.uniforms;
    u.uCenter.value.set(0,0);u.uRadius.value=.7;u.uLook.value.set(look,1,1,3);for(const role of u.uLookRoles.value)role.set(.2,.3,.4);await built.compile();built.render(0);
    const gl=renderer.getContext(),bytes=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);frames.push(bytes);sources.push(activeSources.join("\n"));built.dispose();
   }
   let differences=0;for(let i=0;i<frames[0].length;i++)if(frames[0][i]!==frames[1][i])differences++;
   let repeat=0,maxDelta=0;for(let i=0;i<frames[0].length;i++){if(frames[0][i]!==frames[2][i])repeat++;maxDelta=Math.max(maxDelta,Math.abs(frames[0][i]-frames[1][i]));}
   results.push({mobile,look,bytes:frames[0].length,differingBytes:differences,baselineRepeatDifferingBytes:repeat,maxChannelDelta:maxDelta,shaderSourcesIdentical:sources[0]===sources[1]});
  }
  renderer.dispose();return results;
 });
 report.checks.push(...pixels.map(p=>({check:'weather-off shader equality and pixel repeat control',...p})));if(pixels.some(p=>!p.shaderSourcesIdentical||p.differingBytes>Math.max(p.baselineRepeatDifferingBytes*1.5,p.bytes*.001)))throw Error('Weather-off regression');
 await context.close();
}finally{
 await browser.close();if(before===null){if(existsSync(presetFile))await unlink(presetFile);}else await writeFile(presetFile,before);
 if(existsSync(baselineFile))await unlink(baselineFile);await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(out,JSON.stringify(report));
}
