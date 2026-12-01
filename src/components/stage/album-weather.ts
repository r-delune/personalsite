/** PCHIP: monotone within each interval, bounded at extrema; native-time and seek-pure. */
export const ALBUM_FIELDS=['wetness','haze','warmth','daylight'] as const;
export type AlbumVariables={wetness:number;haze:number;warmth:number;daylight:number};
export function monotoneSlope(a:number,b:number,ha:number,hb:number){if(a*b<=0)return 0;const w1=2*hb+ha,w2=hb+2*ha;return(w1+w2)/(w1/a+w2/b);}
export function prepareAlbumCurve(rows:number[][]){
 if(rows.length<2||rows.some((r,i)=>r.length!==5||r.some(v=>!Number.isFinite(v))||i>0&&r[0]<=rows[i-1][0]||r[0]<0||r[0]>1||r.slice(1).some((v,j)=>v<(j===2?-1:0)||v>1)))throw Error('Invalid album curve');
 const slopes=rows.map(()=>[0,0,0,0]);
 for(let k=1;k<=4;k++)for(let i=0;i<rows.length;i++){
  const prev=Math.max(0,i-1),next=Math.min(rows.length-1,i+1),a=i===0?0: (rows[i][k]-rows[prev][k])/(rows[i][0]-rows[prev][0]),b=i===rows.length-1?0:(rows[next][k]-rows[i][k])/(rows[next][0]-rows[i][0]);
  slopes[i][k-1]=i===0?b:i===rows.length-1?a:monotoneSlope(a,b,rows[i][0]-rows[prev][0],rows[next][0]-rows[i][0]);
 }
 return {rows,slopes};
}
export function sampleAlbumCurve(plan:ReturnType<typeof prepareAlbumCurve>,p:number,out:AlbumVariables={wetness:0,haze:0,warmth:0,daylight:0}){
 const {rows,slopes}=plan;p=Math.max(rows[0][0],Math.min(rows.at(-1)![0],p));let i=0;while(i+2<rows.length&&p>rows[i+1][0])i++;
 const a=rows[i],b=rows[i+1],h=b[0]-a[0],u=(p-a[0])/h,u2=u*u,u3=u2*u;
 for(let k=1;k<=4;k++)out[ALBUM_FIELDS[k-1]]=(2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*h*slopes[i][k-1]+(-2*u3+3*u2)*b[k]+(u3-u2)*h*slopes[i+1][k-1];return out;
}
export type HandoverState=[number,number,number,number,number,string,string,number];
export interface AlbumArc {index?:number;range:[number,number];curve:number[][];entry:HandoverState;exit:HandoverState;opening:number;closing:number;rising:boolean}
export const smoothAlbum=(v:number)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
export function albumBoundaryAt(arc:AlbumArc,time:number,duration:number,reduced=false,out={opening:0,closing:0}){
 out.opening=reduced?0:1-smoothAlbum(time/Math.max(.001,arc.opening));out.closing=reduced?Number(time>=duration):smoothAlbum((time-duration+arc.closing)/Math.max(.001,arc.closing));return out;
}
export const validAlbumArc=(x:any):x is AlbumArc=>!!x&&(x.index===undefined||Number.isInteger(x.index)&&x.index>=0&&x.index<64)&&Array.isArray(x.range)&&x.range.length===2&&x.range[0]>=0&&x.range[1]<=1&&x.range[1]>x.range[0]&&typeof x.rising==='boolean'&&[x.opening,x.closing].every(n=>Number.isFinite(n)&&n>=0&&n<=8)&&[x.entry,x.exit].every(s=>Array.isArray(s)&&s.length===8&&s.slice(0,5).every(Number.isFinite)&&s.slice(5,7).every(c=>typeof c==='string'&&/^#[\da-f]{6}$/i.test(c))&&Number.isFinite(s[7]))&&(()=>{try{prepareAlbumCurve(x.curve);return true;}catch{return false;}})();

export const albumRainFloor=(amount:number,wetness:number,protectedSection=false,rising=false)=>protectedSection||rising?amount:Math.max(amount,.3*wetness);
