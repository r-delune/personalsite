// Provides director contact sheet tooling.
import {createRequire}from'node:module';import{readdirSync,readFileSync,writeFileSync}from'node:fs';
const require=createRequire(import.meta.url),sharp=createRequire(require.resolve('astro/package.json'))('sharp'),dir='artifacts/director';
const files=readdirSync(dir).filter(f=>/^\d+-(still|flowing|driving|bright|deep)\.png$/.test(f)),w=420,h=270,columns=3;
const layers=[];const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
for(let i=0;i<files.length;i++) {
 const file=files[i],id=file.split('-')[0],story=JSON.parse(readFileSync(`public/data/storyboards/${id}.json`)),label=escape(story.title+' · '+file.slice(id.length+1,-4));
 layers.push({input:await sharp(`${dir}/${file}`).resize(w,h-32,{fit:'contain',background:'#0b0c0e'}).png().toBuffer(),left:(i%columns)*w,top:Math.floor(i/columns)*h+32});
 layers.push({input:Buffer.from(`<svg width="${w}" height="32"><rect width="100%" height="100%" fill="#17191d"/><text x="10" y="21" font-size="13" font-family="monospace" fill="#d9d6cf">${label}</text></svg>`),left:(i%columns)*w,top:Math.floor(i/columns)*h});
}
if(files.length)await sharp({create:{width:w*columns,height:h*Math.ceil(files.length/columns),channels:3,background:'#0b0c0e'}}).composite(layers).png().toFile(`${dir}/contact-sheet.png`);
console.log(`Prepared ${files.length} reference frames.`);
