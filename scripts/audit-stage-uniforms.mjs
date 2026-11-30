// Audit bound stage uniforms against expanded shaders and CPU-side adapters.
import {readFile,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import ts from 'typescript';
const path='src/components/stage/scene.ts',source=await readFile(path,'utf8'),ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true),names=new Set();
function visit(node){if(ts.isPropertyAssignment(node)&&/^[ut][A-Z]/.test(node.name.getText(ast))&&ts.isObjectLiteralExpression(node.initializer)&&node.initializer.properties.some(p=>p.name?.getText(ast)==='value'))names.add(node.name.getText(ast));ts.forEachChild(node,visit);}visit(ast);
const contents=`export * from './shaders/common.ts';export * from './shaders/points.ts';export * from './shaders/points-main.ts';export * from './shaders/body.ts';export * from './shaders/post.ts';export * from './weather-transition-glsl.ts';export * from './wave-field.ts';`;
const result=await build({stdin:{contents,resolveDir:new URL('../src/components/stage/',import.meta.url).pathname,loader:'ts'},bundle:true,write:false,platform:'node',format:'cjs',define:{'import.meta.env.DEV':'true','import.meta.env.PUBLIC_AV_RELEASE_ENABLED':'true'},logLevel:'silent'});
const module={exports:{}};new Function('module','exports',result.outputFiles[0].text)(module,module.exports);
const shaders=Object.values(module.exports).filter(v=>typeof v==='string').join('\n').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,''),declarations=[...shaders.matchAll(/\buniform\s+[^;]+;/g)].map(m=>m[0]),body=shaders.replace(/\buniform\s+[^;]+;/g,'');
const cpuConsumers={uBandTint:'ColourFront adapter',uDensity:'CullThreshold/dust density adapter',uExcl:'Exclusion snapshot adapter',uExclCount:'Exclusion snapshot adapter',uSpace:'renderer.setClearColor'};
const rows=[...names].sort().map(name=>({name,glslReads:(body.match(new RegExp('\\b'+name+'\\b','g'))||[]).length,declarations:[...new Set(declarations.filter(s=>new RegExp('\\b'+name+'\\b').test(s)))],cpuReferences:(source.match(new RegExp('\\.'+name+'\\b','g'))||[]).length,...(cpuConsumers[name]?{retainedFor:cpuConsumers[name]}:{})}));
await writeFile('docs/history/stage-uniform-audit.json',JSON.stringify(rows,null,2)+'\n');
console.log(`${rows.length} bound uniforms audited; ${rows.filter(r=>!r.glslReads).length} have no GLSL reads (inspect CPU adapters before removal).`);
