// Detect reflection symmetry from cut contours AND signed bend targets.
// A symmetric outline alone is insufficient when holes or bend angles differ.
const dot=(p,n)=>p[0]*n[0]+p[1]*n[1],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function segmentDistance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return dist(p,[a[0]+t*dx,a[1]+t*dy]);}
export function symmetricBends(model,angles,levels,tolerance=.1){
 const points=model.contours.flat(),edges=model.contours.flatMap(c=>c.map((p,i)=>[p,c[(i+1)%c.length]])),axes=[],seen=new Set();let best={pairs:[],partners:[],axis:null};
 for(const b of model.bends)for(const v of [b.v,[-b.v[1],b.v[0]]]){let n=[...v];if(n[0]<-1e-8||(Math.abs(n[0])<1e-8&&n[1]<0))n=n.map(x=>-x);const key=n.map(x=>x.toFixed(5)).join(',');if(!seen.has(key)){seen.add(key);axes.push(n);}}
 for(const n of axes){const ps=points.map(p=>dot(p,n)),center=(Math.min(...ps)+Math.max(...ps))/2,reflect=p=>{const d=2*(dot(p,n)-center);return [p[0]-d*n[0],p[1]-d*n[1]];};
 if(![...points,...edges.map(([a,b])=>[(a[0]+b[0])/2,(a[1]+b[1])/2])].every(p=>{const q=reflect(p);return edges.some(([a,b])=>segmentDistance(q,a,b)<=tolerance);}))continue;
 const mapping=model.bends.map((b,i)=>{const segments=b.segments.map(s=>[reflect(s.a),reflect(s.b)]),length=b.segments.reduce((s,g)=>s+dist(g.a,g.b),0);return model.bends.findIndex((other,j)=>Math.abs(angles[i]-angles[j])<.1&&levels[i]===levels[j]&&Math.abs(other.segments.reduce((s,g)=>s+dist(g.a,g.b),0)-length)<tolerance&&segments.every(([a,b])=>other.segments.some(s=>segmentDistance(a,s.a,s.b)<=tolerance)&&other.segments.some(s=>segmentDistance(b,s.a,s.b)<=tolerance)));});
 if(mapping.some((j,i)=>j<0||mapping[j]!==i))continue;
 const pairs=mapping.flatMap((j,i)=>j>i?[[i,j]]:[]);if(pairs.length>best.pairs.length)best={pairs,partners:mapping.map((j,i)=>i===j?null:j),axis:{normal:n,offset:center},tolerance};
 }
 return best;
}
export function balancedCandidates(available,done,symmetry){const last=done.at(-1),partner=last===undefined?null:symmetry.partners[last];if(partner!==null&&partner!==undefined&&!done.includes(partner))return available.includes(partner)?[partner]:[];return available;}
export function balancedOrder(order,symmetry){const out=[];for(const id of order){if(out.includes(id))continue;out.push(id);const p=symmetry.partners[id];if(p!==null&&p!==undefined&&!out.includes(p))out.push(p);}return out;}
