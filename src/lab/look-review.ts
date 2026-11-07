// Imported only by the look-review browser harness. Uses the real HUD component.
import {h,render} from 'preact';
import OrbitPlayhead from '../components/player/OrbitPlayhead';
import '../components/player/player.css';
let host:HTMLDivElement|null=null;
export function reviewPlayhead(id:string,value:number,max:number,storyboardUrl?:string){
 if(!host){host=document.createElement('div');host.className='play-hud is-on is-awake';host.style.cssText='opacity:1;visibility:visible;pointer-events:none';document.body.append(host);}
 render(h(OrbitPlayhead,{id,value,max,storyboardUrl,onPreview:()=>{},onCommit:()=>{}}),host);
}
