// Renders journey matrix.
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url),sharp=createRequire(require.resolve('astro/package.json'))('sharp');
const out='artifacts/minimal-home',data=JSON.parse(await readFile(`${out}/journey-captures.json`,'utf8'));
const time=s=>`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`;
const label=c=>`${c.title} · ${c.label==='peak'?'Peak':Number(c.label)+'%'} · ${time(c.position)}`;
const layers=[];
for(let i=0;i<data.captures.length;i++) {
 const c=data.captures[i],text=label(c);
 const labelSvg=Buffer.from(`<svg width="480" height="30"><rect width="480" height="30" fill="#101217"/><text x="14" y="20" fill="#e9edf2" font-family="sans-serif" font-size="14">${text}</text></svg>`);
 const tile=await sharp(c.path).resize(480,300).extend({top:30,bottom:0,left:0,right:0,background:'#101217'}).composite([{input:labelSvg,top:0,left:0}]).toBuffer();
 layers.push({input:tile,left:(i%4)*480,top:Math.floor(i/4)*330});
}
await sharp({create:{width:1920,height:990,channels:3,background:'#0b0c0e'}}).composite(layers).jpeg({quality:92}).toFile(`${out}/journey-matrix.jpg`);
const cards=data.captures.map(c=>`<figure><a href="${c.path.split('/').at(-1)}"><img src="${c.path.split('/').at(-1)}" alt="${label(c)}" loading="lazy"></a><figcaption>${label(c)}<small>Journey ${Math.round(Number(c.state.journey)*100)}% · radius ${c.state.radius} · density ${c.state.density} · quality ${c.state.quality}</small></figcaption></figure>`).join('\n');
await writeFile(`${out}/index.html`,`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Home journey comparison</title><style>body{margin:32px;background:#0b0c0e;color:#e9edf2;font:14px/1.6 system-ui}main{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}figure{margin:0}img{display:block;width:100%;border-radius:6px}small{display:block;color:#9ca6b4}a{color:inherit}@media(max-width:900px){main{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:500px){main{grid-template-columns:1fr}}</style><h1>Home, from arrival to resolution</h1><p>Enrose, Damit and 26' at 5%, 35%, the peak and 95%. Click any image for full size. Native playback, labelled seek positions; transients suppressed for comparison.</p><main>${cards}</main></html>\n`);
console.log(`${out}/journey-matrix.jpg`);
