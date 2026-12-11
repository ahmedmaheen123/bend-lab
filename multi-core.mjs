import * as THREE from './vendor/three.module.js';
import {parseDXF} from './paired-core.mjs';
import {detectBendLines} from './bend-lines.mjs';
import {closedContours} from './contours.mjs';
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0)/2);
const key=p=>p.map(v=>Math.round(v*100000)).join(',');
const edgeKey=(a,b)=>[key(a),key(b)].sort().join('|');
function split(poly,g,positive){const out=[],d=p=>g.n[0]*p[0]+g.n[1]*p[1]-g.offset;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=d(a),db=d(b),ina=positive?da>=-1e-9:da<=1e-9,inb=positive?db>=-1e-9:db<=1e-9;if(ina)out.push(a);if(ina!==inb&&Math.abs(da-db)>1e-12){const t=da/(da-db);out.push(a.map((v,k)=>v+t*(b[k]-v)));}}return out;}
export function multiFromDXF(text,units='auto',selected=null){
 const dxf=parseDXF(text),layers=selected??dxf.autoLayers,detected=detectBendLines(dxf,layers,units),scale=detected.sourceUnit==='inches'?25.4:1;
 if(detected.count>24)throw Error('This folding preview supports up to 24 bend axes.');
 const selectedSet=new Set(layers),inventor=dxf.layers.includes('IV_OUTER_PROFILE');
 const isCut=l=>inventor?['IV_OUTER_PROFILE','IV_INTERIOR_PROFILES'].includes(l):!selectedSet.has(l)&&!/^iv_(tangent|arc_centers|tool_center|feature_profiles)/i.test(l);
 const bad=(dxf.unsupportedEntities||[]).filter(e=>isCut(e.layer)&&!['ARC','CIRCLE'].includes(e.type));if(bad.length)throw Error('Bend lines were detected, but the folding surface needs supported cut contours. Unsupported: '+[...new Set(bad.map(x=>x.type))].join(', '));
 const cut=dxf.segments.filter(s=>isCut(s.layer)).map(s=>({a:s.a.map(v=>v*scale),b:s.b.map(v=>v*scale)})),contours=closedContours(cut);if(!contours.length)throw Error('No closed cut surface found.');
 const inside=(p,l)=>{let v=false;for(let i=0,j=l.length-1;i<l.length;j=i++){const a=l[i],b=l[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])v=!v;}return v;};
 if(contours.slice(1).some(l=>!inside(l[0],contours[0])))throw Error('Use one connected outer profile with enclosed holes.');
 const loops=contours.map(l=>l.map(p=>new THREE.Vector2(...p))),verts=loops.flat(),faces=THREE.ShapeUtils.triangulateShape(loops[0],loops.slice(1));let polys=faces.map(f=>f.map(i=>[verts[i].x,verts[i].y]));
 for(const g of detected.groups){const next=[];for(const p of polys){const ds=p.map(p=>g.n[0]*p[0]+g.n[1]*p[1]-g.offset);if(Math.min(...ds)<-1e-8&&Math.max(...ds)>1e-8){for(const sign of [true,false]){const q=split(p,g,sign);if(q.length>=3&&area(q)>1e-7)next.push(q);}}else next.push(p);}polys=next;if(polys.length>30000)throw Error('Cut surface is too detailed for this preview.');}
 const parent=polys.map((_,i)=>i),find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;},edges=new Map();
 const bendFor=(a,b)=>detected.groups.findIndex(g=>Math.abs(g.n[0]*a[0]+g.n[1]*a[1]-g.offset)<.0001&&Math.abs(g.n[0]*b[0]+g.n[1]*b[1]-g.offset)<.0001&&g.segments.some(s=>{const t=p=>g.v[0]*p[0]+g.v[1]*p[1],mid=(t(a)+t(b))/2;return mid>=Math.min(t(s.a),t(s.b))-.001&&mid<=Math.max(t(s.a),t(s.b))+.001;}));
 polys.forEach((p,i)=>p.forEach((a,j)=>{const b=p[(j+1)%p.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-7)return;const k=edgeKey(a,b);if(!edges.has(k))edges.set(k,{a,b,polys:[],bend:bendFor(a,b)});edges.get(k).polys.push(i);}));
 for(const e of edges.values())if(e.polys.length===2&&e.bend<0)parent[find(e.polys[0])]=find(e.polys[1]);
 const ids=[...new Set(polys.map((_,i)=>find(i)))],panels=ids.map(()=>({polys:[],area:0})),index=new Map(ids.map((id,i)=>[id,i]));polys.forEach((p,i)=>{const panel=panels[index.get(find(i))];panel.polys.push(p);panel.area+=area(p);});
 const links=new Map();for(const e of edges.values())if(e.polys.length===2&&e.bend>=0){const pair=e.polys.map(i=>index.get(find(i))).sort((a,b)=>a-b);if(pair[0]===pair[1])continue;const k=pair.join(':');if(links.has(k)&&links.get(k).bend!==e.bend)throw Error('Two panels share multiple axes; this bend network needs a deformation solver.');links.set(k,{panels:pair,bend:e.bend});}
 const hinges=[...links.values()];if(new Set(hinges.map(h=>h.bend)).size!==detected.count)throw Error('Some bend lines do not separate connected panels. Check their endpoints.');
 const root=panels.reduce((best,p,i)=>p.area>panels[best].area?i:best,0),visited=new Set([root]),tree=[];for(const current of visited)for(const h of hinges){if(!h.panels.includes(current))continue;const child=h.panels.find(p=>p!==current);if(visited.has(child))continue;visited.add(child);const g=detected.groups[h.bend],poly=panels[child].polys[0],center=poly.reduce((a,p)=>[a[0]+p[0]/poly.length,a[1]+p[1]/poly.length],[0,0]);tree.push({...h,parent:current,child,sign:Math.sign(g.n[0]*center[0]+g.n[1]*center[1]-g.offset)||1});}if(visited.size!==panels.length)throw Error('The cut surface has disconnected panels.');
 const model={panels,tree,hinges,root,contours,bends:detected.groups,detected,units,layers};
 const testOrder=model.bends.map((_,i)=>i);for(let bend=0;bend<testOrder.length;bend++){const angles=testOrder.map(i=>i===bend?35:0),matrices=foldMatrices(model,angles,testOrder,testOrder.length);for(const h of hinges)for(const s of model.bends[h.bend].segments)for(const p of [s.a,s.b]){const a=new THREE.Vector3(...p,0).applyMatrix4(matrices[h.panels[0]]),b=new THREE.Vector3(...p,0).applyMatrix4(matrices[h.panels[1]]);if(a.distanceTo(b)>.05)throw Error('This bend network requires coupled deformation; its panels cannot fold independently around these axes.');}}
 return model;
}
export function foldMatrices(model,angles,order,time){
 if(angles.length!==model.bends.length||angles.some(a=>!Number.isFinite(a)||Math.abs(a)>180.5))throw Error('Enter a bend rotation between -180° and +180°.');
 if(order.length!==angles.length||new Set(order).size!==order.length||order.some(i=>!Number.isInteger(i)||i<0||i>=angles.length))throw Error('Each bend must occur once in the order.');
 const progress=angles.map(()=>0);order.forEach((id,i)=>progress[id]=Math.max(0,Math.min(1,time-i)));
 const matrices=model.panels.map(()=>new THREE.Matrix4());for(const h of model.tree){const g=model.bends[h.bend],a=g.segments[0].a,axis=new THREE.Vector3(...g.v,0),rotation=new THREE.Matrix4().makeRotationAxis(axis,h.sign*model.bends.reduce((sum,b,i)=>sum+((i===h.bend||b.hemOf===h.bend)?angles[i]*progress[i]:0),0)*Math.PI/180),local=new THREE.Matrix4().makeTranslation(a[0],a[1],0).multiply(rotation).multiply(new THREE.Matrix4().makeTranslation(-a[0],-a[1],0));matrices[h.child]=matrices[h.parent].clone().multiply(local);}return matrices;
}
export function panelGeometry(panel,thickness){const data=[];const tri=(a,b,c,z)=>data.push(a[0],a[1],z,b[0],b[1],z,c[0],c[1],z);const boundaries=new Map();for(const p of panel.polys){for(let i=1;i<p.length-1;i++){tri(p[0],p[i],p[i+1],thickness/2);tri(p[i+1],p[i],p[0],-thickness/2);}p.forEach((a,i)=>{const b=p[(i+1)%p.length],k=edgeKey(a,b);if(boundaries.has(k))boundaries.delete(k);else boundaries.set(k,[a,b]);});}for(const [a,b] of boundaries.values()){const t=thickness/2;data.push(a[0],a[1],-t,b[0],b[1],-t,b[0],b[1],t,a[0],a[1],-t,b[0],b[1],t,a[0],a[1],t);}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(data,3));geo.computeVertexNormals();return geo;}
