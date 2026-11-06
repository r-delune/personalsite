/** Diagnostics only. Storage and readers are prepared once, never in record(). */
export const JUMP_EVENTS = { seek:1, phase:2, load:4, item:8, resize:16, quality:32, context:64 } as const;
export class JumpJournal {
  readonly fields:string[]=[];
  readonly data:Float64Array;
  private readers:(()=>number)[]=[];
  private cursor=0;
  private count=0;
  private events=0;
  constructor(sources:Record<string,()=>number>,capacity=601) {
    this.fields=Object.keys(sources);this.readers=Object.values(sources);
    this.data=new Float64Array(capacity*(this.fields.length+1));
  }
  event(bits:number){this.events|=bits;}
  record(){
    const stride=this.fields.length+1,capacity=this.data.length/stride,offset=this.cursor*stride;
    this.data[offset]=this.events;this.events=0;
    for(let i=0;i<this.readers.length;i++)this.data[offset+i+1]=this.readers[i]();
    this.cursor=(this.cursor+1)%capacity;this.count=Math.min(capacity,this.count+1);
  }
  snapshot(){
    const stride=this.fields.length+1,capacity=this.data.length/stride,rows=[];
    for(let i=0;i<this.count;i++) {const start=((this.cursor-this.count+i+capacity)%capacity)*stride;rows.push(Array.from(this.data.subarray(start,start+stride)));}
    return {version:1,fields:['events',...this.fields],events:JUMP_EVENTS,rows};
  }
}

/** Numeric uniforms include every family after its last adapter and filter. */
export function uniformReaders(uniforms:Record<string,{value:any}>) {
  const readers:Record<string,()=>number>={};
  function add(name:string,value:any,get:()=>any){
    if(typeof value==='number')readers[name]=get;
    else if(value?.isColor)for(const k of ['r','g','b'])readers[`${name}.${k}`]=()=>get()[k];
    else if(value?.isVector2||value?.isVector3||value?.isVector4){for(const k of ['x','y','z','w'])if(k in value)readers[`${name}.${k}`]=()=>get()[k];}
    else if(Array.isArray(value)||ArrayBuffer.isView(value)){const list=value as ArrayLike<any>;for(let i=0;i<list.length;i++)add(`${name}[${i}]`,list[i],()=>get()[i]);}
  }
  for(const [key,entry] of Object.entries(uniforms))add(key,entry.value,()=>entry.value);
  return readers;
}
