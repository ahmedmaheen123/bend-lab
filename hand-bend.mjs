// Hand-bend detection: a bend line that runs through a row of repeated, evenly spaced holes
// (perforation / lancing) is a hand bend — formed by the operator, not on the press brake.
const area=pts=>{let s=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];s+=a[0]*b[1]-b[0]*a[1];}return Math.abs(s)/2;};
const centroid=pts=>pts.reduce((c,p)=>[c[0]+p[0]/pts.length,c[1]+p[1]/pts.length],[0,0]);
export function detectHandBends(model){
 const found=new Map(),holes=(model.contours??[]).slice(1).filter(c=>c.length>=3).map(c=>({c:centroid(c),a:area(c)})).filter(h=>h.a>0);
 model.bends.forEach((g,id)=>{if(g.hemOf!==undefined)return;
  const p0=g.segments[0].a,v=[g.v[0],g.v[1]],len=Math.hypot(...v)||1,u=[v[0]/len,v[1]/len];
  const along=p=>(p[0]-p0[0])*u[0]+(p[1]-p0[1])*u[1],off=p=>Math.abs((p[0]-p0[0])*u[1]-(p[1]-p0[1])*u[0]);
  const ts=g.segments.flatMap(s=>[along(s.a),along(s.b)]),lo=Math.min(...ts),hi=Math.max(...ts);
  const row=holes.filter(h=>{const size=Math.sqrt(h.a);return off(h.c)<=Math.max(1.5,.6*size)&&along(h.c)>=lo-size-25&&along(h.c)<=hi+size+25;}).map(h=>({t:along(h.c),a:h.a})).sort((x,y)=>x.t-y.t);
  if(row.length<3)return;
  const as=row.map(h=>h.a);if(Math.max(...as)/Math.min(...as)>1.6)return;
  const gaps=row.slice(1).map((h,i)=>h.t-row[i].t),mean=gaps.reduce((s,x)=>s+x,0)/gaps.length,sd=Math.sqrt(gaps.reduce((s,x)=>s+(x-mean)**2,0)/gaps.length);
  if(mean<=0||sd/mean>.35)return;
  found.set(id,{holes:row.length,pitch:mean,holeSize:Math.sqrt(as.reduce((s,x)=>s+x,0)/as.length)});
 });
 return found;
}
