// Measures home eager.
import { readFile, stat } from 'node:fs/promises';
import { init, parse } from 'es-module-lexer';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
export async function measureHomeEager(root='dist') {
  await init;
  const html=await readFile(`${root}/index.html`,'utf8');
  const urls=new Set();
  const enqueue=(url,base='https://build.local/')=>{
    const resolved=new URL(url,base);
    if(resolved.origin==='https://build.local'&&resolved.pathname.endsWith('.js'))urls.add(resolved.pathname);
  };
  for(const m of html.matchAll(/(?:src|component-url|renderer-url)="([^" ]+\.js)"/g))enqueue(m[1]);
  for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))
    for(const i of parse(m[1])[0])if(i.d===-1&&i.n)enqueue(i.n);
  for(const url of urls){
    const code=await readFile(root+url,'utf8');
    for(const i of parse(code)[0])if(i.d===-1&&i.n)enqueue(i.n,'https://build.local'+url);
  }
  const files=await Promise.all([...urls].sort().map(async path=>({path,bytes:(await stat(root+path)).size})));
  return {bytes:files.reduce((n,f)=>n+f.bytes,0),files,rendererLazy:!files.some(f=>/\/(?:runtime\.|scene\.|three\.)/.test(f.path))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(JSON.stringify(await measureHomeEager(),null,2));
