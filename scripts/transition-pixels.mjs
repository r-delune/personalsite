// Image-space checks. No renderer uniforms participate in limb detection.
export function imageBrightness(bytes){let sum=0;for(let k=0;k<bytes.length;k+=4){for(const [j,w]of [[0,.2126],[1,.7152],[2,.0722]]){const x=bytes[k+j]/255;sum+=w*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);}}return sum/(bytes.length/4);}
export function brightnessDip(means,before,after){const threshold=.6*Math.min(before,after);return means.findIndex(v=>v<threshold);}
export function exclusionFraction(r,width,height){return Math.max(0,Math.min(width,r.right)-Math.max(0,r.left))*Math.max(0,Math.min(height,r.bottom)-Math.max(0,r.top))/(width*height);}
export function detectPlanetLimbs(bytes,width,height){
 const light=new Float32Array(width*height);for(let i=0;i<light.length;i++)light[i]=(.2126*bytes[i*4]+.7152*bytes[i*4+1]+.0722*bytes[i*4+2])/255;
 const edges=[];for(let y=2;y<height-2;y++)for(let x=2;x<width-2;x++){const p=y*width+x,gx=light[p+1]-light[p-1],gy=light[p+width]-light[p-width],m=Math.hypot(gx,gy);if(m>.012&&light[p]>.035)edges.push({x,y,nx:gx/m,ny:gy/m,m});}
 edges.sort((a,b)=>b.m-a.m);edges.length=Math.min(edges.length,2000);
 const bin=4,margin=Math.round(height*.45),cols=Math.ceil((width+2*margin)/bin),rows=Math.ceil((height+2*margin)/bin),minR=Math.max(10,Math.round(Math.min(width,height)*.08)),maxR=Math.round(Math.min(width,height)*.8),radii=Math.ceil((maxR-minR)/2),votes=new Float32Array(cols*rows*radii);
 for(const e of edges)for(let ri=0;ri<radii;ri++){const r=minR+ri*2;for(const sign of [-1,1]){const cx=Math.round((e.x+sign*e.nx*r+margin)/bin),cy=Math.round((e.y+sign*e.ny*r+margin)/bin);if(cx>=0&&cx<cols&&cy>=0&&cy<rows)votes[(ri*rows+cy)*cols+cx]+=Math.min(.12,e.m);}}
 const peaks=[];for(let i=0;i<votes.length;i++)if(votes[i]>.2)peaks.push({i,score:votes[i]});peaks.sort((a,b)=>b.score-a.score);
 const sample=(x,y)=>x<0||x>=width||y<0||y>=height?null:light[Math.round(y)*width+Math.round(x)];
 const circles=[];
 for(const peak of peaks.slice(0,300)){
  let x=(peak.i%cols)*bin-margin,y=(Math.floor(peak.i/cols)%rows)*bin-margin,r=minR+Math.floor(peak.i/(cols*rows))*2;
  // Refine against edge normals. A partial arc of the primary rim must not
  // masquerade as a smaller offset circle (especially at the viewport edge).
  let aa=0,ab=0,bb=0,ac=0,bc=0,n=0;
  const support=[];
  for(const e of edges){const dx=e.x-x,dy=e.y-y,d=Math.hypot(dx,dy);if(Math.abs(d-r)>4||Math.abs((dx*e.nx+dy*e.ny)/d)<.8)continue;const a=e.ny,b=-e.nx,c=a*e.x+b*e.y,w=e.m;aa+=w*a*a;ab+=w*a*b;bb+=w*b*b;ac+=w*a*c;bc+=w*b*c;support.push(e);n++;}
  const determinant=aa*bb-ab*ab;if(n<12||determinant<1e-6)continue;
  const nx=(ac*bb-bc*ab)/determinant,ny=(bc*aa-ac*ab)/determinant;
  if(Math.hypot(nx-x,ny-y)>10)continue;
  let radius=0,weight=0;for(const e of support){radius+=Math.hypot(e.x-nx,e.y-ny)*e.m;weight+=e.m;}
  radius/=weight;if(Math.abs(radius-r)>6)continue;x=nx;y=ny;r=radius;
  if(circles.some(c=>Math.hypot(x-c.x,y-c.y)<Math.max(12,r*.3)&&Math.abs(r-c.r)<r*.35))continue;
  let visible=0,supported=0;const sectors=new Set();
  for(let a=0;a<96;a++){const angle=a*Math.PI*2/96,dx=Math.cos(angle),dy=Math.sin(angle);let rim=0,valid=false;for(let d=-2;d<=2;d++){const v=sample(x+dx*(r+d),y+dy*(r+d));if(v!==null){rim=Math.max(rim,v);valid=true;}}if(!valid)continue;visible++;const outside=sample(x+dx*(r+7),y+dy*(r+7))??0,inside=sample(x+dx*(r-7),y+dy*(r-7))??0;if(rim>.055&&rim>outside*1.2+.012&&rim>inside*1.05+.006){supported++;sectors.add(Math.floor(a/12));}}
  const coverage=supported/Math.max(1,visible);
  if(visible>=24&&coverage>.64&&sectors.size>=3)circles.push({x,y,r,coverage,supported,visible,score:peak.score});
 }
 // Interior circular terrain patches are not additional outer limbs.
 const largest=Math.max(0,...circles.map(c=>c.r));
 return circles.filter(c=>c.r>=largest*.65&&!circles.some(other=>other!==c&&other.r>c.r&&Math.hypot(c.x-other.x,c.y-other.y)+c.r<=other.r+8));
}
