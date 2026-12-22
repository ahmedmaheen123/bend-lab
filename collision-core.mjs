import {installedSegments} from './tool-stations.mjs';
import {toolPieces} from './tool-horns.mjs';
import {gaugeBoxes} from './multi-gauge.mjs';
import * as THREE from './vendor/three.module.js';
import {toolProfiles,trialTools,selfCrossing} from './sequence-core.mjs';
import './machine.js';
const EPS=.05; // mm: ignore nominal contact and numerical noise, report penetration only.
function bounds(vertices){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const p of vertices)for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k]);}return {min,max};}
const overlap=(a,b)=>a.min.every((v,i)=>v<=b.max[i]&&a.max[i]>=b.min[i]);
function prism(poly,length,name,center=0){
 const area=poly.reduce((s,p,i)=>{const q=poly[(i+1)%poly.length];return s+p[0]*q[1]-q[0]*p[1];},0),points=area>0?poly:[...poly].reverse(),planes=[];
 for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy);planes.push([-dy/n,dx/n,0,(-dy*a[0]+dx*a[1])/n+EPS]);}
 planes.push([0,0,1,-length/2+EPS],[0,0,-1,-length/2+EPS]);
 for(const p of planes)p[3]+=p[2]*center;return {name,planes,...bounds(points.flatMap(p=>[[...p,center-length/2],[...p,center+length/2]]))};
}
export function boxCollider(b){const min=b.at.map((x,i)=>x-b.size[i]/2),max=b.at.map((x,i)=>x+b.size[i]/2),planes=[];for(let i=0;i<3;i++){const a=[0,0,0,min[i]+EPS],c=[0,0,0,-max[i]+EPS];a[i]=1;c[i]=-1;planes.push(a,c);}return {name:b.name,min,max,planes};}
export function trianglePenetrates(tri,c){if(!overlap(bounds(tri),c))return false;let poly=tri;
 for(const plane of c.planes){const distance=p=>p[0]*plane[0]+p[1]*plane[1]+p[2]*plane[2]-plane[3],out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a),db=distance(b);if(da>=0)out.push(a);if((da>=0)!==(db>=0)){const u=da/(da-db);out.push(a.map((v,k)=>v+(b[k]-v)*u));}}poly=out;if(poly.length<3)return false;}
 // Require finite clipped area, not an edge touching a plane.
 const a=poly[0];for(let i=1;i<poly.length-1;i++){const b=poly[i].map((x,k)=>x-a[k]),c=poly[i+1].map((x,k)=>x-a[k]);if(Math.hypot(b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0])>1e-8)return true;}return false;
}
export function collidersFor(m,frame){const t=trialTools(m),profiles=toolProfiles(frame.nose,t),out=[];
 for(const {name,poly,length,center} of toolPieces(t,profiles)){const vs=poly.map(p=>new THREE.Vector2(...p));for(const face of THREE.ShapeUtils.triangulateShape(vs,[]))out.push(prism(face.map(i=>poly[i]),length,name,center));}
 out.push(...gaugeBoxes(frame.gauge).map(boxCollider));
 out.push(...BendMachine.boxes(frame.nose,t,m.machine).filter(b=>!b.name.includes('screen')&&!b.name.includes('cap')).map(boxCollider));return out;
}
export function checkMeshes(meshes,colliders){const hits=new Set();for(const mesh of meshes){mesh.updateMatrixWorld(true);const a=mesh.geometry.attributes.position;if(!a)continue;const arr=a.array,idx=mesh.geometry.index?.array;if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();const box=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld),bb={min:box.min.toArray(),max:box.max.toArray()},candidates=colliders.filter(c=>overlap(bb,c));if(!candidates.length)continue;
 const n=a.count,e=mesh.matrixWorld.elements,P=new Array(n);for(let i=0;i<n;i++){const x=arr[i*3],y=arr[i*3+1],z=arr[i*3+2],w=1/(e[3]*x+e[7]*y+e[11]*z+e[15]);P[i]=[(e[0]*x+e[4]*y+e[8]*z+e[12])*w,(e[1]*x+e[5]*y+e[9]*z+e[13])*w,(e[2]*x+e[6]*y+e[10]*z+e[14])*w];}
 let live=candidates.filter(c=>!hits.has(c.name));const count=idx?.length??n;
 for(let i=0;i<count&&live.length;i+=3){const A=P[idx?idx[i]:i],B=P[idx?idx[i+1]:i+1],C=P[idx?idx[i+2]:i+2],x0=Math.min(A[0],B[0],C[0]),x1=Math.max(A[0],B[0],C[0]),y0=Math.min(A[1],B[1],C[1]),y1=Math.max(A[1],B[1],C[1]),z0=Math.min(A[2],B[2],C[2]),z1=Math.max(A[2],B[2],C[2]);let found=false;
  for(const c of live){if(x0>c.max[0]||x1<c.min[0]||y0>c.max[1]||y1<c.min[1]||z0>c.max[2]||z1<c.min[2]||hits.has(c.name))continue;if(trianglePenetrates([A,B,C],c)){hits.add(c.name);found=true;}}
  if(found)live=live.filter(c=>!hits.has(c.name));}
 }return [...hits];}
export function frameCollisions(m,frame,meshes){const hits=checkMeshes(meshes,collidersFor(m,frame));if(selfCrossing(frame.shape.points))hits.push('Sheet self-crossing (section)');return {hits,penetrationTolerance:EPS,method:'Rendered sheet triangles vs approximate tool solids and machine boxes; section centerline self-crossing. Discrete frames, no swept volume or backgauge.'};}
