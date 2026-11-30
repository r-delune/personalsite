/** The only table to edit when swapping recurring private signatures. */
export const THEME_SIGNATURES=[
 {id:1,name:'ember',palette:['#b8322a','#f08a4b'] as const,mix:.7,effect:1},
 {id:2,name:'aurora',palette:['#387c62','#7962a5'] as const,mix:.45,effect:2},
 {id:3,name:'gold rain',palette:['#aa752c','#dfbb69'] as const,mix:.5,effect:3},
] as const;
const smooth=(v:number)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
/** [at, id, duration?]. Legacy two-column marks hold to the next section.
 * Explicit duration=8 is used for HIT/minor marks. Latest mark always wins. */
export function themeAt(marks:readonly number[][]|undefined,sections:readonly {start:number;end:number}[],time:number,out={id:0,amount:0}){
 out.id=0;out.amount=0;if(!marks)return out;
 let index=-1;for(let i=0;i<marks.length;i++)if(marks[i][0]<=time)index=i;else break;if(index<0)return out;
 const mark=marks[index],age=time-mark[0];let end=mark[0]+8;for(let i=0;i<sections.length;i++)if(mark[0]>=sections[i].start&&mark[0]<sections[i].end){end=sections[i].end;break;}const duration=Math.min(mark[2]??(end-mark[0]),marks[index+1]?marks[index+1][0]-mark[0]:Infinity);
 if(age<0||age>=duration||duration<4)return out;
 out.id=mark[1];out.amount=smooth(age/2)*(1-smooth((age-(duration-Math.min(3,duration/2)))/Math.min(3,duration/2)));return out;
}
