import {readFileSync,existsSync,mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {weatherSettings,WEATHER_CONTROLS,LINE_PRESETS,RAIN_PRESETS} from '../components/stage/weather.ts';
const file='inputs/weather-presets.json';
export function weatherLocal(req){
 return process.env.PHONE_DEV_SERVER!=='1'&&!req.headers['x-phone-gateway']&&!req.headers.forwarded&&
 !Object.keys(req.headers).some(k=>k.startsWith('x-forwarded-'))&&
 /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(req.headers.host||'')&&
 ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
}
export function validWeatherPreset(p){
 return p&&typeof p.name==='string'&&p.name.trim().length>0&&p.name.length<=80&&p.settings&&
 Object.entries(WEATHER_CONTROLS).every(([k,[,min,max]])=>Number.isFinite(p.settings[k])&&p.settings[k]>=min&&p.settings[k]<=max)&&
 LINE_PRESETS.includes(p.settings.line)&&RAIN_PRESETS.includes(p.settings.rain)&&['fake','track'].includes(p.settings.drive)&&
 ['track','outhere','roundy-dn','sometimes-rain','sa-pa'].includes(p.settings.palette);
}
export async function weatherPresets(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');
 if(!weatherLocal(req)){res.statusCode=403;return res.end(JSON.stringify({error:'Weather lab is local to your Mac.'}));}
 if(req.method==='GET')return res.end(existsSync(file)?readFileSync(file):'{"version":1,"presets":[]}');
 if(req.method!=='POST'){res.statusCode=405;return res.end('{}');}
 if(req.headers.origin!==`http://${req.headers.host}`||req.headers['sec-fetch-site']==='cross-site'||!req.headers['content-type']?.startsWith('application/json')){res.statusCode=403;return res.end('{"error":"Same-origin JSON required."}');}
 let raw='',oversized=false;
 for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>32768){oversized=true;break;}}
 if(oversized){res.statusCode=413;return res.end('{"error":"Preset too large."}');}
 let p;try{p=JSON.parse(raw);}catch{res.statusCode=400;return res.end('{"error":"Invalid JSON."}');}
 if(!validWeatherPreset(p)){res.statusCode=422;return res.end('{"error":"Invalid preset."}');}
 // No await between read and rename: saves serialize on the local event loop.
 const data=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{version:1,presets:[]};
 const preset={name:p.name.trim(),settings:weatherSettings(p.settings)},index=data.presets.findIndex(x=>x.name===preset.name);
 if(index<0&&data.presets.length>=200){res.statusCode=422;return res.end('{"error":"Preset limit reached."}');}
 if(index<0)data.presets.push(preset);else data.presets[index]=preset;
 mkdirSync('inputs',{recursive:true});writeFileSync(file+'.tmp',JSON.stringify(data,null,2)+'\n',{mode:0o600});renameSync(file+'.tmp',file);
 res.end('{"ok":true}');
}
