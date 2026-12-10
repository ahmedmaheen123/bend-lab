// A box cross-section has two opposing 90-degree walls on the same panel.
// Inspect every possible base: a deep box's largest panel can be a wall.
export function boxGapWarnings(model,angles){
 if(!model)return [];
 const rows=[],dot=(p,v)=>p[0]*v[0]+p[1]*v[1];
 for(const [i,base] of model.panels.entries()){
 const links=model.hinges.filter(h=>h.panels.includes(i));
 for(let j=0;j<links.length;j++)for(let k=j+1;k<links.length;k++){
 const a=links[j],b=links[k],ga=model.bends[a.bend],gb=model.bends[b.bend];
 if(!Number.isFinite(angles[a.bend])||!Number.isFinite(angles[b.bend])||Math.abs(Math.abs(angles[a.bend])-90)>.01||Math.abs(angles[a.bend]-angles[b.bend])>.01||Math.abs(dot(ga.v,gb.v))<.999999)continue;
 const n=ga.n,project=p=>dot(p,n),da=project(ga.segments[0].a),db=project(gb.segments[0].a),B=Math.abs(db-da),lo=Math.min(da,db),hi=Math.max(da,db);
 if(B<.01||base.polys.some(poly=>poly.some(p=>project(p)<lo-.05||project(p)>hi+.05)))continue;
 const span=s=>[dot(s.a,ga.v),dot(s.b,ga.v)].sort((x,y)=>x-y);
 if(!ga.segments.some(s=>gb.segments.some(t=>{const x=span(s),y=span(t);return Math.min(x[1],y[1])-Math.max(x[0],y[0])>.05;})))continue;
 for(const [wall,other,d,opp] of [[a,b,da,db],[b,a,db,da]]){
 const panel=model.panels[wall.panels.find(id=>id!==i)];let L=0;for(const poly of panel.polys)for(const p of poly)L=Math.max(L,(project(p)-d)*Math.sign(d-opp));
 if(L>=B-1e-8)rows.push({wall:wall.bend,active:other.bend,B:B/25.4,L:L/25.4,g:(B-L)/Math.SQRT2/25.4});
 }
 }}
 return rows;
}
