import {hingeOf} from './hem-ops.mjs';
import {Mesh,Vector3} from './vendor/three.module.js';
import {panelGeometry} from './multi-core.mjs';
import {boxCollider,checkMeshes} from './collision-core.mjs';
import {pressSetup} from './press-setup.mjs';
const collisionCache=new WeakMap();
function sheetMeshes(model,frame,t){let entry=collisionCache.get(model);if(!entry||entry.t!==t){entry?.meshes.forEach(m=>m.geometry.dispose());entry={t,meshes:model.panels.map(p=>new Mesh(panelGeometry(p,t)))};collisionCache.set(model,entry);}entry.meshes.forEach((m,i)=>{m.matrixAutoUpdate=false;m.matrix.copy(frame.placement).multiply(frame.matrices[i]);m.updateMatrixWorld(true);});return entry.meshes;}
let fingerW=10;
// Finger width along the bend line: SafanDarley does not publish it, so it is a setting (measure your stop face).
// Finger profile (side view): flat underside level with the support ledge, a stepped stop tip (step 1 is the stop face,
// step 2 behind it) and a thick arm running back to the crossbar.
export const fingerProfile={under:6,tip:[15,8],step:[20,14],arm:20,head:150};
export function fingerBoxes(p,i=0){const F=fingerProfile,w=fingerW,aw=Math.max(w,20),y0=p.y-F.under;return [
{name:`Backgauge ${i+1}`,size:[F.tip[0],F.tip[1]+F.under,w],at:[p.x+F.tip[0]/2,y0+(F.tip[1]+F.under)/2,p.z],finish:'silver'},
{name:`Backgauge ${i+1}`,size:[F.step[0],F.step[1]+F.under,w],at:[p.x+F.tip[0]+F.step[0]/2,y0+(F.step[1]+F.under)/2,p.z],finish:'silver'},
{name:`Backgauge arm ${i+1}`,size:[F.head,F.arm+F.under,aw],at:[p.x+F.tip[0]+F.step[0]+F.head/2,y0+(F.arm+F.under)/2,p.z],finish:'silver'},
...((p.supportDepth??12)>0?[{name:`Backgauge support ledge ${i+1}`,size:[p.supportDepth??12,6,w],at:[p.x-(p.supportDepth??12)/2,p.y-3,p.z],finish:'silver'}]:[])];}
// The finger must never sit in the die or the lower holder.
export function hitsDie(boxes,tools){const W=(tools.dieWidth??60)/2,H=tools.dieH??60;return boxes.some(b=>{const x0=b.at[0]-b.size[0]/2,x1=b.at[0]+b.size[0]/2,y0=b.at[1]-b.size[1]/2;return (x0<W&&x1>-W&&y0<0)||(x0<43.5&&x1>-43.5&&y0<-H);});}
// Machine coordinates: +X behind the die; Z along the bed; Y vertical.
// R zero is the die shoulder plane. Published (E-Brake 100-3100 spec sheet): X travel 550 mm (21.65 in), R reach 150 mm (5.9 in),
// second stop 570 mm, third stop 1000 mm, dX on the right finger ±50 mm. Finger width/depth: not published (setting).
// Manual limits: X reach 550 mm (main stop), 575 mm on the lay-on (second) stop, R reach 150 mm (taken as ±75 about
// the die shoulder; the R zero datum is not published), dX 100 mm stroke (±50) on the Z2 finger, Z along the 3100 bed.
export const gaugeLimits={minX:18,maxX:550,layOnX:575,maxDX:50,minR:-75,maxR:75,minZ:-1500,maxZ:1500,retract:25,minSpacing:30};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function distance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],u=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy);}
function inside(p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if(distance(p,a,b)<1e-5)return true;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function parked(reason,requested=[]){return [-100,100].map((z,i)=>({x:525,y:-50,z,supportDepth:12,valid:false,reason,requested:requested[i]??null,state:'Parked · unreachable setup'}));}
// Flat-pattern facts that never change while a part is studied: which panel edges lie on the cut outline, and which lie on
// which bend segment. Worked out once per model instead of at every pose.
const flatFacts=new WeakMap();
function factsFor(model){let f=flatFacts.get(model);const same=f&&f.contour===model.contours[0]&&f.hinges===model.hinges&&f.hinges.length===f.count&&f.panels.length===model.panels.length&&model.panels.every((p,i)=>p===f.panels[i]&&p.polys===f.polys[i]&&p.polys.length===f.outer[i].length&&p.polys.every((q,k)=>q.length===f.outer[i][k].length));if(same)return f;
 const outline=model.contours[0],on=(a,b)=>outline.some((v,i)=>distance(a,v,outline[(i+1)%outline.length])<.02&&distance(b,v,outline[(i+1)%outline.length])<.02);
 const outer=model.panels.map(p=>p.polys.map(poly=>poly.map((a,j)=>on(a,poly[(j+1)%poly.length])))),corners=model.panels.map((p,i)=>p.polys.map(poly=>poly.map((a,j)=>{const b=poly[(j+1)%poly.length],m=new Set();model.hinges.forEach((h,k)=>{if(h.panels.includes(i))model.bends[h.bend].segments.forEach((e,q)=>{if(distance(a,e.a,e.b)<.02&&distance(b,e.a,e.b)<.02)m.add(k+':'+q);});});return m;})));
 f={panels:[...model.panels],polys:model.panels.map(p=>p.polys),contour:outline,hinges:model.hinges,count:model.hinges.length,outer,corners};flatFacts.set(model,f);return f;}
export function gaugeTarget(model,frame,t){{const w=Number(model.setup?.fingerWidth);fingerW=Number.isFinite(w)&&w>0?w:10;}
 const h=hingeOf(model,frame.id),mat=frame.placement.clone().multiply(frame.matrices[h.parent]),zs=model.bends[frame.id].segments.flatMap(s=>[s.a,s.b]).map(p=>new Vector3(...p,0).applyMatrix4(mat).z),lo=Math.min(...zs),hi=Math.max(...zs),facts=factsFor(model),edges=[];
 const normals=model.panels.map((_,i)=>new Vector3(0,0,1).transformDirection(frame.placement.clone().multiply(frame.matrices[i])));
 const formed=model.hinges.filter(h=>h.bend!==frame.id&&Math.abs(normals[h.panels[0]].dot(normals[h.panels[1]]))<.999).flatMap(h=>model.bends[h.bend].segments.map((segment,q)=>({...segment,panels:h.panels,key:model.hinges.indexOf(h)+':'+q})));
 model.panels.forEach((panel,i)=>{const matrix=frame.placement.clone().multiply(frame.matrices[i]),normal=normals[i],inverse=matrix.clone().invert();for(let k=0;k<panel.polys.length;k++)for(let poly=panel.polys[k],j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],near=facts.corners[i][k][j],corner=near.size?formed.find(e=>near.has(e.key)):undefined;if(facts.outer[i][k][j]||corner)edges.push({a:new Vector3(...a,0).applyMatrix4(matrix),b:new Vector3(...b,0).applyMatrix4(matrix),normal,inverse,panel,matrix,corner,kind:corner?'Supported bend corner':Math.abs(normal.y)>.999?'Supported flat edge':'Supported formed flange edge',contactNormals:corner?corner.panels.map(i=>normals[i]):[normal]});}});
 const tools=pressSetup(model.setup).tools,dieHalf=(tools.dieWidth??60)/2;
 const candidate=z=>{const hits=[];for(const e of edges){const {a,b}=e;if(!((a.z<=z&&b.z>z)||(b.z<=z&&a.z>z)))continue;const u=(z-a.z)/(b.z-a.z),surfaceX=a.x+(b.x-a.x)*u,midY=a.y+(b.y-a.y)*u,xOffset=Math.max(...e.contactNormals.map(n=>Math.abs(n.x)))*t/2,yOffset=Math.max(...e.contactNormals.map(n=>Math.abs(n.y)))*t/2,x=surfaceX+xOffset,y=midY-yOffset,supportDepth=Math.min(12,x-12,x-dieHalf-1);if(x<=0)continue;
 // Short rear flange lying flat on the die: the shelf would run into the die, but the sheet is already carried by the die
 // shoulders, so the finger only needs its stop face (no shelf). The stop tip itself must still be behind the die.
 if(supportDepth<4){if(Math.abs(e.normal.y)>.999&&Math.abs(y)<.6&&x>dieHalf+1){hits.push({x,y,z,supportDepth:0,valid:true,flatSupport:true,stopOnly:true,contactKind:e.kind,state:e.kind+' / stop face only, sheet resting on the die'});}continue;}
 let supported=false;
 if(Math.abs(e.normal.y)>.999){
 // A horizontal flange or the base next to an already formed bend can rest on the ledge.
 supported=[xOffset+1,supportDepth-1].every(d=>[-4,0,4].every(dz=>{const q=new Vector3(x-d,midY,z+dz).applyMatrix4(e.inverse);return e.panel.polys.some(poly=>inside([q.x,q.y],poly));}));
 }else if(Math.abs(e.normal.x)>.999&&Math.abs(a.y-b.y)<.02&&z>=Math.min(a.z,b.z)+5&&z<=Math.max(a.z,b.z)-5){
 // A downward formed flange can rest its lower free edge on the ledge.
 // Reject an upper edge: placing a ledge below it would run through the flange.
 const ys=e.panel.polys.flat().map(p=>new Vector3(...p,0).applyMatrix4(e.matrix).y);supported=Math.min(...ys)>=midY-.02&&Math.max(...ys)>midY+.1;
 }
 if(supported&&e.corner&&Math.abs(e.normal.y)>.999){for(const pi of e.corner.panels){if(Math.abs(normals[pi].y)>.999)continue;const pm=frame.placement.clone().multiply(frame.matrices[pi]);if(model.panels[pi].polys.flat().some(p=>new Vector3(...p,0).applyMatrix4(pm).y<midY-.05))supported=false;}}
 if(supported)hits.push({x,y,z,supportDepth,valid:true,flatSupport:Math.abs(e.normal.y)>.999,contactKind:e.kind,state:e.kind+' / rear datum located'});}
 return hits.sort((a,b)=>b.x-a.x||a.y-b.y);};
 const allZ=edges.flatMap(e=>[e.a.z,e.b.z]),zMin=Math.min(...allZ),zMax=Math.max(...allZ);
 const probes=[.3,.7,.2,.8,.4,.6,.1,.9].map(u=>lo+(hi-lo)*u);
 for(let i=1;i<20;i++)probes.push(zMin+(zMax-zMin)*i/20);
 for(const e of edges){const a=Math.min(e.a.z,e.b.z),b=Math.max(e.a.z,e.b.z);if(b-a>=12)probes.push((a+b)/2,a+6,b-6);}
 const meshes=sheetMeshes(model,frame,t);
 const all=[...new Set(probes)].flatMap(candidate),options=all.filter(g=>!hitsDie(fingerBoxes(g),tools)&&!checkMeshes(meshes,fingerBoxes(g).map(boxCollider)).length);let reason=all.length&&all.every(g=>hitsDie(fingerBoxes(g),tools))?'Finger would hit the die — the part cannot be located without touching the tooling.':'No reachable pair of supported flat edges, formed flange edges or bend corners found.';
 let best=null,bestRank=Infinity;for(let i=0;i<options.length;i++)for(let j=i+1;j<options.length;j++){const pair=[options[i],options[j]].sort((a,b)=>a.z-b.z);if(pair[1].z-pair[0].z<gaugeLimits.minSpacing)continue;if(Math.abs(pair[0].y-pair[1].y)>.05){reason='Rear edges need different support heights; both fingers share one height.';continue;}const L=gaugeLimits;if(pair.some(g=>g.x<L.minX)){reason=`Rear edge is only ${Math.min(...pair.map(g=>g.x)).toFixed(1)} mm behind the bend line — closer than the ${L.minX} mm minimum backgauge X.`;continue;}if(pair.some(g=>g.x>L.layOnX-L.retract)){reason=`Rear stop beyond X travel (${L.maxX} mm reach, ${L.layOnX} mm on the lay-on stop, ${L.retract} mm withdrawal).`;continue;}if(pair.some(g=>g.y<L.minR||g.y>L.maxR)){reason=`Support height outside R travel (${L.maxR-L.minR} mm).`;continue;}if(pair.some(g=>g.z<L.minZ||g.z>L.maxZ)){reason='Finger outside Z travel.';continue;}if(Math.abs(pair[0].x-pair[1].x)>L.maxDX){reason=`Rear stops differ by more than the ${L.maxDX} mm dX stroke of the Z2 finger.`;continue;}if(pair[1].z-pair[0].z<Math.max(L.minSpacing,fingerW+5)){reason='Fingers would overlap along the bed.';continue;}const y=Math.min(...pair.map(g=>g.y));const rank=(pair.every(g=>g.flatSupport)?0:2)+(pair.some(g=>g.x>L.maxX-L.retract)?1:0);if(rank<bestRank){best=pair.map(g=>({...g,y,...(g.x>L.maxX-L.retract?{layOn:true,state:g.state+' · lay-on (second) stop'}:{}),...(Math.abs(pair[0].x-pair[1].x)>.05?{dX:g.x-Math.min(pair[0].x,pair[1].x)}:{})}));bestRank=rank;if(rank===0)return best;}}
 if(best)return best;
 // One finger is enough when no pair fits: use the best single stop and move the other finger clear along the bed.
 {const L=gaugeLimits,ok=options.filter(g=>g.x>=L.minX&&g.x<=L.layOnX-L.retract&&g.y>=L.minR&&g.y<=L.maxR&&g.z>=L.minZ&&g.z<=L.maxZ).sort((a,b)=>(b.flatSupport-a.flatSupport)||((a.x>L.maxX-L.retract)-(b.x>L.maxX-L.retract))||Math.abs(a.z-(lo+hi)/2)-Math.abs(b.z-(lo+hi)/2));
  // Second finger: not in contact, but still inside every travel rule (same R height, dX within ±50, Z travel, spacing),
  // clear of the part and the die. Try beside the part first, then behind the part's rear edge.
  const gap=Math.max(L.minSpacing,fingerW+5),zs=[zMax+fingerW+60,zMin-fingerW-60,...[...new Set(probes)]];
  for(const g of ok){const one={...g,single:true,...(g.x>L.maxX-L.retract?{layOn:true}:{}),state:g.state+' · one finger'+(g.x>L.maxX-L.retract?' on the lay-on stop':'')};
   const tries=zs.filter(z=>z>=L.minZ&&z<=L.maxZ&&Math.abs(z-g.z)>=gap).sort((a,b)=>(a>zMax||a<zMin?0:1)-(b>zMax||b<zMin?0:1)||Math.abs(a-g.z)-Math.abs(b-g.z));
   for(const z of tries)for(const dx of [0,L.maxDX/2,L.maxDX]){const x=g.x+dx;if(x>L.layOnX-L.retract)continue;const idle={...g,x,z,idle:true,valid:true,contactKind:'Not in contact',state:'Second finger not in contact · one-finger support'};const boxes=fingerBoxes(idle);if(hitsDie(boxes,tools)||checkMeshes(meshes,boxes.map(boxCollider)).length)continue;return [one,idle].sort((a,b)=>a.z-b.z);}}}
 // Say so plainly when the only rear edge is simply too close to the bend line for a finger.
 if(!options.some(g=>g.x>=gaugeLimits.minX)){const rear=Math.max(...edges.flatMap(e=>[e.a.x,e.b.x]));if(rear>0&&rear<gaugeLimits.minX)reason=`Rear edge is only ${rear.toFixed(1)} mm behind the bend line — closer than the ${gaugeLimits.minX} mm minimum backgauge X.`;}
 return parked(reason,options.slice(0,2));
}
export function gaugeBoxes(gauge){if(!gauge?.length)return [];const x=Math.min(800,Math.max(...gauge.map(g=>g.x))+230),y=gauge.reduce((n,g)=>n+g.y,0)/gauge.length;return [
...gauge.flatMap((p,i)=>[
...fingerBoxes(p,i),
...(x-p.x-185>1?[{name:`Backgauge arm ${i+1}`,size:[x-p.x-185,26,Math.max(fingerW,20)],at:[(p.x+185+x)/2,p.y+7,p.z],finish:'silver'}]:[]),
{name:`Backgauge carriage ${i+1}`,size:[55,50,65],at:[x,p.y-35,p.z],finish:'body'},
{name:`Backgauge stop bolt ${i+1}`,size:[12,12,12],at:[p.x+50,p.y-6,p.z],finish:'dark'}]),
{name:'Backgauge Z crossbeam',size:[75,100,3100],at:[x,y-85,0],finish:'body'},
{name:'Backgauge Z guide',size:[10,14,3060],at:[x-43,y-45,0],finish:'silver'},
...[-1400,1400].flatMap(z=>[
{name:'Backgauge R tower',size:[70,250,85],at:[x,y-250,z],finish:'body'},
{name:'Backgauge X rail',size:[650,18,24],at:[485,-420,z],finish:'silver'},
{name:'Backgauge X carriage',size:[100,65,110],at:[x,-390,z],finish:'body'},
{name:'Backgauge drive motor',size:[80,80,110],at:[850,-440,z],finish:'dark'}])];}
export function movingGauge(a,b,p,last){
 // Locate/support during loading, retract before forming, reposition only once withdrawn.
 const u=last?0:smooth((p-.85)/.1),retract=p<.08?0:p<.15?25*smooth((p-.08)/.07):last||p<.975?25:25*(1-smooth((p-.975)/.025));
 return a.map((v,i)=>{const n=last?v:b[i],valid=(u===0?v.valid:u===1?n.valid:v.valid&&n.valid),x=v.x*(1-u)+n.x*u+retract,y=v.y*(1-u)+n.y*u,z=v.z*(1-u)+n.z*u;return {x:clamp(x,gaugeLimits.minX,gaugeLimits.layOnX),y:clamp(y,gaugeLimits.minR,gaugeLimits.maxR),z:clamp(z,gaugeLimits.minZ,gaugeLimits.maxZ),supportDepth:v.supportDepth*(1-u)+n.supportDepth*u,flatSupport:u<.5?v.flatSupport:n.flatSupport,contactKind:u<.5?v.contactKind:n.contactKind,valid,reason:valid?'':(v.reason||n.reason),idle:!!(u<.5?v.idle:n.idle),single:!!(u<.5?v.single:n.single),state:!valid?'Parked · unreachable setup':(u<.5?v.idle:n.idle)?'Second finger not in contact · one-finger support':retract<.01?((u<.5?v.contactKind:n.contactKind)||'Rear edge')+' / physically supported':p<.85||last?'Retracted inside machine':'Repositioning inside machine',requested:valid?undefined:(v.requested||n.requested)};});
}
export function gaugeProblem(gauge){return gauge?.find(g=>!g.valid)?.reason??'';}

export function supportRank(gauge){return gaugeProblem(gauge)?2:gauge.some(g=>g.idle)?1:gauge.every(g=>g.flatSupport||g.contactKind==='Supported flat edge')?0:1;}
