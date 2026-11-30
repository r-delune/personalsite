import { useEffect, useRef } from 'preact/hooks';

const smooth = (n:number) => {const p=Math.max(0,Math.min(1,n));return p*p*(3-2*p);};

/** Text drawn as the same cream grains as the transport controls. The real text stays in the DOM for layout and copy. */
export default function GrainText(props:{ text:string; size:number; className?:string }) {
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const el=canvas.current,ctx=el?.getContext('2d');if(!el||!ctx||!props.text)return;
    let frame=0,disposed=false;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    void document.fonts.load(`500 ${props.size}px "Geist Variable"`).catch(()=>{}).then(()=>{
      if(disposed)return;
      const dpr=Math.min(devicePixelRatio||1,2),font=`500 ${props.size}px "Geist Variable", sans-serif`;
      const probe=document.createElement('canvas').getContext('2d')!;probe.font=font;
      const w=Math.ceil(probe.measureText(props.text).width+props.size*.2),h=Math.ceil(props.size*1.4);
      const mask=document.createElement('canvas');mask.width=w;mask.height=h;
      const m=mask.getContext('2d')!;m.font=font;m.textBaseline='middle';m.fillStyle='#fff';
      if('letterSpacing' in m)(m as CanvasRenderingContext2D & {letterSpacing:string}).letterSpacing=`${props.size*.02}px`;
      m.fillText(props.text,props.size*.05,h/2);
      const data=m.getImageData(0,0,w,h).data,step=Math.max(1,props.size/19);
      let seed=48271;const random=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
      const grains:{x:number;y:number;dx:number;dy:number;r:number;a:number}[]=[];
      for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
        const jx=x+(random()-.5)*step*.6,jy=y+(random()-.5)*step*.6;
        const v=data[(Math.floor(jy)*w+Math.floor(jx))*4+3];
        if(v>70){const angle=random()*Math.PI*2,d=10+random()*26;grains.push({x:jx,y:jy,dx:Math.cos(angle)*d,dy:Math.sin(angle)*d,r:.5+random()*.4,a:.7+random()*.3});}
      }
      el.width=w*dpr;el.height=h*dpr;el.style.width=`${w}px`;el.style.height=`${h}px`;ctx.setTransform(dpr,0,0,dpr,0,0);
      const start=performance.now();
      const render=(now:number)=>{
        if(disposed)return;
        const form=reduced?1:smooth((now-start)/900),scatter=1-form;
        ctx.clearRect(0,0,w,h);
        for(const g of grains){
          ctx.fillStyle=`rgba(232,222,202,${g.a*form})`;
          ctx.beginPath();ctx.arc(g.x+g.dx*scatter*scatter,g.y+g.dy*scatter*scatter,g.r,0,Math.PI*2);ctx.fill();
        }
        if(form<1)frame=requestAnimationFrame(render);
      };
      frame=requestAnimationFrame(render);
    });
    return()=>{disposed=true;cancelAnimationFrame(frame);};
  },[props.text,props.size]);
  return <span class={`grain-text ${props.className??''}`}><canvas ref={canvas} aria-hidden="true"/><span class="grain-text-copy">{props.text}</span></span>;
}
