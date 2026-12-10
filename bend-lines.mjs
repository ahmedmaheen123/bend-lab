// Bend detection is independent of cut-contour support and formed-part recognition.
export function detectBendLines(dxf,layers,unitChoice='auto'){
 const selected=new Set(layers),scale=unitChoice==='inch'?25.4:unitChoice==='mm'?1:dxf.units===1?25.4:dxf.units===4?1:null;
 if(!scale)throw Error('Select inches or millimeters to measure bend lines.');
 if(!selected.size)throw Error('Select the layer containing bend centerlines.');
 for(const layer of selected){
  if((dxf.entityTypes?.[layer]||[]).some(t=>!['LINE','LWPOLYLINE','POLYLINE'].includes(t))||(dxf.unsupportedEntities||[]).some(e=>e.layer===layer))throw Error('Selected bend layers must contain straight, planar centerlines only. Keep cut geometry on separate layers.');
 }
 const segments=dxf.segments.filter(s=>selected.has(s.layer)).map(s=>({...s,a:s.a.map(v=>v*scale),b:s.b.map(v=>v*scale)}));
 if(!segments.length)throw Error('No bend centerlines found on the selected layers.');
 const groups=[],tol=.03;
 for(const s of segments){const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],length=Math.hypot(dx,dy);let v=[dx/length,dy/length];if(v[0]<-1e-8||Math.abs(v[0])<=1e-8&&v[1]<0)v=v.map(x=>-x);
  const n=[-v[1],v[0]],offset=n[0]*s.a[0]+n[1]*s.a[1];let g=groups.find(g=>Math.abs(g.v[0]*v[1]-g.v[1]*v[0])<1e-6&&Math.abs(g.n[0]*s.a[0]+g.n[1]*s.a[1]-g.offset)<tol);
  if(!g){g={v,n,offset,segments:[]};groups.push(g);}g.segments.push(s);
 }
 const directions=[];for(const g of groups)if(!directions.some(v=>Math.abs(v[0]*g.v[1]-v[1]*g.v[0])<1e-6))directions.push(g.v);
 const pts=segments.flatMap(s=>[s.a,s.b]),min=[0,1].map(k=>Math.min(...pts.map(p=>p[k]))),max=[0,1].map(k=>Math.max(...pts.map(p=>p[k])));
 return {segments,groups,count:groups.length,segmentCount:segments.length,parallel:directions.length===1,directionCount:directions.length,min,max,sourceUnit:scale===25.4?'inches':'millimeters',warnings:(dxf.unsupportedEntities||[]).filter(e=>!selected.has(e.layer)&&!['ARC','CIRCLE'].includes(e.type)).map(e=>`${e.type} on ${e.layer}`)};
}
