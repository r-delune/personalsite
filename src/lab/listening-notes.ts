// Brian's listening notes in the storyboard: press N while a track plays to note that
// moment. Each note keeps its time and the section it falls in. Notes live in their own
// file (.local-tracks/authoring/listening-notes-vu.json), so saving never reloads the page
// and storyboard regeneration never overwrites them.
import {$player,playTrack,seek} from '../lib/player';

interface NoteTrack {id:string;title:string;duration:number;media:{id:string;href:string};sections:{start:number;end:number;label:string;locatorAt:number}[]}
interface Note {id:string;trackId:string;title:string;t:number;locator:string;section:number|null;text:string;tags:string[]}
const TAGS=['more','less','surprise here','too busy','too similar','love this','colour','timing'];
const clock=(t:number)=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;

export function bindListeningNotes(o:{selected:()=>NoteTrack|null;sectionIndex:()=>number;token:Promise<string>;fail:(error:unknown)=>void}){
 const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
 const box=el<HTMLTextAreaElement>('listen-note'),list=el('notes-list'),at=el('notes-at'),tagBox=el('note-tags'),saveButton=el<HTMLButtonElement>('note-save'),cancelButton=el<HTMLButtonElement>('note-cancel'),count=el('notes-count'),strip=el('section-strip');
 let notes:Note[]=[],draft:{t:number;section:number;locator:string;editing?:string;shot?:string}|null=null;const chosen=new Set<string>();
 // Brian (1 Dec): a picture of the stage at the noted moment, saved with the note.
 const withShot=document.createElement('label');withShot.className='note-shot-toggle';const shotBox=document.createElement('input');shotBox.type='checkbox';shotBox.checked=true;withShot.append(shotBox,' with picture');saveButton.after(withShot);
 function grab(){try{const stage=document.querySelector<HTMLCanvasElement>('#stage canvas');if(!stage||!stage.width)return undefined;(window as unknown as {__review?:{controller?:{renderNow?:()=>void}}}).__review?.controller?.renderNow?.();const w=Math.min(1280,stage.width),h=Math.round(stage.height*w/stage.width),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d')!.drawImage(stage,0,0,w,h);return c.toDataURL('image/jpeg',.82);}catch{return undefined;}}
 async function sendShot(id:string,image:string){const r=await fetch('/__local-tracks/note-shot',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':await o.token},body:JSON.stringify({id,image})});if(!r.ok)throw Error('The picture was not saved. Restart the dev server if this keeps happening.');}
 tagBox.replaceChildren(...TAGS.map(tag=>{const b=document.createElement('button');b.type='button';b.textContent=tag;b.dataset.tag=tag;b.setAttribute('aria-pressed','false');return b;}));
 const syncTags=()=>{for(const b of tagBox.querySelectorAll<HTMLButtonElement>('button'))b.setAttribute('aria-pressed',String(chosen.has(b.dataset.tag!)));};
 tagBox.onclick=e=>{const b=(e.target as Element).closest<HTMLButtonElement>('button');if(!b)return;const tag=b.dataset.tag!;chosen.has(tag)?chosen.delete(tag):chosen.add(tag);if(!draft)start(false);syncTags();};

 async function post(body:Record<string,unknown>){
  const r=await fetch('/__local-tracks/notes',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':await o.token},body:JSON.stringify({album:'vu',...body})});
  const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'The note was not saved.');notes=data.notes;render();return data;
 }
 // The moment a note is about: the playhead if this track is playing, else the selected section's locator.
 function moment(){
  const t=o.selected();if(!t)return null;const s=$player.get(),playing=s.id===t.media.id;
  const time=playing?s.time:t.sections[o.sectionIndex()]?.locatorAt??0;
  const section=Math.max(0,t.sections.findLastIndex(x=>x.start<=time));
  return {t:time,section,locator:t.sections[section]?.label??''};
 }
 function start(focus=true){const m=moment();if(!m)return;draft={...m,shot:shotBox.checked?grab():undefined};at.textContent=`Note at ${clock(m.t)} · ${m.locator}`;cancelButton.hidden=false;if(focus)box.focus();}
 function reset(){draft=null;box.value='';chosen.clear();syncTags();cancelButton.hidden=true;at.textContent='Press N while listening to note that moment. Enter saves, Esc cancels.';}
 async function save(){
  const t=o.selected();if(!t)return;if(!draft)start(false);const d=draft!;const text=box.value.trim(),tags=[...chosen];
  if(!text&&!tags.length){reset();box.blur();return;}
  saveButton.disabled=true;
  try{if(d.editing)await post({op:'update',id:d.editing,text,tags});else{const before=new Set(notes.map(n=>n.id));await post({op:'add',trackId:t.id,title:t.title,t:d.t,section:d.section,locator:d.locator,text,tags});const added=notes.find(n=>!before.has(n.id));if(added&&d.shot&&shotBox.checked)await sendShot(added.id,d.shot).then(render).catch(o.fail);}reset();box.blur();}
  catch(error){o.fail(error);}finally{saveButton.disabled=false;}
 }
 saveButton.onclick=()=>void save();cancelButton.onclick=()=>{reset();box.blur();};
 box.addEventListener('focus',()=>{if(!draft)start(false);});
 box.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();void save();}else if(e.key==='Escape'){e.preventDefault();reset();box.blur();}});

 function render(){
  const t=o.selected();for(const m of strip.querySelectorAll('.note-mark'))m.remove();
  const mine=t?notes.filter(n=>n.trackId===t.id).sort((a,b)=>a.t-b.t):[];
  count.textContent=mine.length?String(mine.length):'';
  list.replaceChildren(...mine.map(n=>{
   const li=document.createElement('li'),jump=document.createElement('button'),body=document.createElement('p'),meta=document.createElement('span'),edit=document.createElement('button'),remove=document.createElement('button');
   jump.className='note-time';jump.textContent=clock(n.t);jump.title='Play from here';
   jump.onclick=()=>{const s=$player.get();if(t&&s.id===t.media.id)seek(n.t);else if(t)void playTrack(t.media.id,n.t,t.media.href);};
   meta.className='note-meta';meta.textContent=[n.locator,...n.tags].filter(Boolean).join(' · ');
   body.textContent=n.text;
   edit.textContent='Edit';edit.className='note-small';edit.onclick=()=>{draft={t:n.t,section:n.section??0,locator:n.locator,editing:n.id};box.value=n.text;chosen.clear();n.tags.forEach(x=>chosen.add(x));syncTags();at.textContent=`Editing the note at ${clock(n.t)} · ${n.locator}`;cancelButton.hidden=false;box.focus();};
   remove.textContent='Delete';remove.className='note-small';remove.onclick=()=>{if(remove.dataset.confirm){void post({op:'delete',id:n.id}).catch(o.fail);}else{remove.dataset.confirm='1';remove.textContent='Delete?';setTimeout(()=>{delete remove.dataset.confirm;remove.textContent='Delete';},3000);}};
   const head=document.createElement('div');head.className='note-head';head.append(jump,meta,edit,remove);li.append(head);if(n.text)li.append(body);const img=document.createElement('img');img.className='note-shot';img.alt='';img.loading='lazy';img.src=`/__local-tracks/note-shot/${n.id}.jpg?v=${Date.now()}`;img.onerror=()=>img.remove();li.append(img);return li;
  }));
  if(t)for(const n of mine){const mark=document.createElement('i');mark.className='note-mark';mark.style.left=`${Math.min(100,n.t/t.duration*100)}%`;mark.title=`${clock(n.t)} ${n.text}`;strip.append(mark);}
 }
 reset();
 void fetch('/__local-tracks/notes?album=vu').then(r=>r.json()).then(d=>{notes=d.notes||[];render();}).catch(o.fail);
 return {render,start};
}
