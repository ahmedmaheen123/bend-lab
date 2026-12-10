import * as THREE from './vendor/three.module.js';
import {bendAllowance} from './sequence-core.mjs';
const cache=new WeakMap();
export function neutralStations(m){const x=[0];let s=0;for(let i=0;i<m.lengths.length;i++){s+=m.lengths[i];x.push(s);if(i<m.angles.length){const ba=bendAllowance(m,i);for(let j=1;j<=32;j++)x.push(s+ba*j/32);s+=ba;}}return x;}
function clip(poly,x,greater){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ina=greater?a[0]>=x:a[0]<=x,inb=greater?b[0]>=x:b[0]<=x;if(ina)out.push(a);if(ina!==inb){const t=(x-a[0])/(b[0]-a[0]);out.push([x,a[1]+t*(b[1]-a[1])]);}}return out;}
export function sheetTemplate(m){
 if(cache.has(m))return cache.get(m);if(!m.contours?.length)return null;
 const loops=m.contours.map(l=>l.map(p=>new THREE.Vector2(...p))),verts=loops.flat(),faces=THREE.ShapeUtils.triangulateShape(loops[0],loops.slice(1));
 if(!faces.length)throw Error('Cut outline could not be triangulated.');
 const stations=neutralStations(m),cuts=[-Infinity,...stations,Infinity],triangles=[];
 const add=(a,b,c,side,bend)=>triangles.push({v:[[...a,side],[...b,side],[...c,side]],bend});
 function bendAt(s){let x=0;for(let i=0;i<m.angles.length;i++){x+=m.lengths[i];const ba=bendAllowance(m,i);if(s>=x&&s<=x+ba)return i;x+=ba;}return -1;}
 for(const f of faces){const tri=f.map(i=>[verts[i].x,verts[i].y]),min=Math.min(...tri.map(p=>p[0])),max=Math.max(...tri.map(p=>p[0]));for(let j=0;j<cuts.length-1;j++){if(cuts[j]>=max||cuts[j+1]<=min)continue;const poly=clip(clip(tri,cuts[j],true),cuts[j+1],false);for(let k=1;k<poly.length-1;k++){const [a,b,c]=[poly[0],poly[k],poly[k+1]];if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))<1e-8)continue;const bend=bendAt((a[0]+b[0]+c[0])/3);add(a,b,c,.5,bend);add(c,b,a,-.5,bend);}}}
 for(const loop of m.contours)for(let i=0;i<loop.length;i++){const a=loop[i],b=loop[(i+1)%loop.length],ts=[0,1];if(Math.abs(b[0]-a[0])>1e-9)for(const x of stations){const t=(x-a[0])/(b[0]-a[0]);if(t>0&&t<1)ts.push(t);}ts.sort((a,b)=>a-b);for(let j=0;j<ts.length-1;j++){const point=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],A=point(ts[j]),B=point(ts[j+1]),bend=bendAt((A[0]+B[0])/2);triangles.push({v:[[...A,-.5],[...B,-.5],[...B,.5]],bend},{v:[[...A,-.5],[...B,.5],[...A,.5]],bend});}}
 const template={stations,triangles};cache.set(m,template);return template;
}
export function cutSheetMeshes(m,shape,activeId,materials,zSign=1){
 const t=sheetTemplate(m);if(!t)return null;const normal=[],active=[];
 function vertex([s,w,side]){let lo=0,hi=t.stations.length-1;while(lo+1<hi){const mid=(lo+hi)>>1;if(t.stations[mid]<=s)lo=mid;else hi=mid;}const a=shape.points[lo],b=shape.points[lo+1],f=(s-t.stations[lo])/(t.stations[lo+1]-t.stations[lo]),h=a.h+(b.h-a.h)*f;return [a.x+(b.x-a.x)*f-Math.sin(h)*m.thickness*side*zSign,a.y+(b.y-a.y)*f+Math.cos(h)*m.thickness*side*zSign,(w-m.width/2)*zSign];}
 for(const tri of t.triangles){const target=tri.bend===activeId?active:normal;for(const v of tri.v)target.push(...vertex(v));}
 return [[normal,materials.sheet],[active,materials.active]].filter(([v])=>v.length).map(([v,mat])=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();return new THREE.Mesh(g,mat);});
}
