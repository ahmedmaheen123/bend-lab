import {hingeOf} from './hem-ops.mjs';
import {stationFor} from './tool-stations.mjs';
import {pressSetup} from './press-setup.mjs';
import {gaugeTarget,movingGauge} from './multi-gauge.mjs';
import {removalPose,removalClearance} from './removal-motion.mjs';
import * as THREE from './vendor/three.module.js';
import {foldMatrices} from './multi-core.mjs';
const V=p=>new THREE.Vector3(...p),smooth=t=>t*t*(3-2*t);
export function hingeError(model,matrices){let max=0;for(const h of model.hinges){const g=model.bends[h.bend];for(const s of g.segments)for(const p of [s.a,s.b])max=Math.max(max,V([...p,0]).applyMatrix4(matrices[h.panels[0]]).distanceTo(V([...p,0]).applyMatrix4(matrices[h.panels[1]])));}return max;}
export function multiStation(model,angles,order,step,fraction,thickness,feed=1,shift=null){
 const matrices=foldMatrices(model,angles,order,step+fraction),id=order[step],h=hingeOf(model,id),g=model.bends[id],points=g.segments.flatMap(s=>[s.a,s.b]),center=points.reduce((p,a)=>p.add(V([...a,0])),new THREE.Vector3()).divideScalar(points.length).applyMatrix4(matrices[h.parent]),axis=V([...g.v,0]).transformDirection(matrices[h.parent]),pn=new THREE.Vector3(0,0,1).transformDirection(matrices[h.parent]),cn=new THREE.Vector3(0,0,1).transformDirection(matrices[h.child]);
 let ny=pn.clone().add(cn).normalize();const centroid=i=>model.panels[i].polys[0].reduce((p,a)=>p.add(V([...a,0])),new THREE.Vector3()).divideScalar(model.panels[i].polys[0].length).applyMatrix4(matrices[i]).sub(center);
 if(angles[id]<0)ny.negate();axis.multiplyScalar(feed);const nx=ny.clone().cross(axis).normalize(),rotation=new THREE.Matrix4().set(nx.x,nx.y,nx.z,0,ny.x,ny.y,ny.z,0,axis.x,axis.y,axis.z,0,0,0,0,1),halfAngle=Math.abs(angles[id]*fraction)*Math.PI/360,offset=thickness/(2*Math.cos(halfAngle)),depth=-pressSetup(model.setup).tools.v/2*Math.tan(halfAngle)+offset,position=new THREE.Vector3(0,depth,0).sub(center.clone().applyMatrix4(rotation));const station=stationFor(model,id,feed);if(shift===null&&station){const zs=points.map(p=>V([...p,0]).applyMatrix4(matrices[h.parent]).sub(center).dot(axis));shift=station.center-(Math.min(...zs)+Math.max(...zs))/2;}position.z+=shift??0;rotation.setPosition(position);
 // Raise the rounded punch tip to tangent contact with both upper sheet faces.
 return {matrices,placement:rotation,nose:depth+offset+pressSetup(model.setup).tools.punchR*(1/Math.cos(halfAngle)-1),id,phase:'Bend',hingeError:hingeError(model,matrices)};
}
const plans=new WeakMap();
function plan(model,angles,order,step,thickness,feeds,shifts){let cache=plans.get(model);if(!cache){cache=new Map();plans.set(model,cache);}const key=[angles.join(','),order.join(','),feeds.join(','),shifts.join(','),step,thickness,JSON.stringify(model.setup),JSON.stringify(model.toolLayout)].join('|');if(cache.has(key))return cache.get(key);
 const a=multiStation(model,angles,order,step,1,thickness,feeds[step]??1,shifts[step]??null),last=step===order.length-1,b=last?a:multiStation(model,angles,order,step+1,0,thickness,feeds[step+1]??1,shifts[step+1]??null);
 // Only the part of the sheet over or behind the tooling has to pass between punch and die: the part is withdrawn toward
 // the operator (-x), so whatever already hangs in front of the clamp/holder never goes under the punch.
 const setup0=pressSetup(model.setup),front=-Math.max(43.5,(model.setup?.clampWidth??82)/2,(setup0.tools.punchWidth??0)/2);
 const clearance=f=>{let min=Infinity,max=-Infinity;const add=(x,y)=>{if(x>=front){min=Math.min(min,y);max=Math.max(max,y);}};model.panels.forEach((panel,i)=>{const matrix=f.placement.clone().multiply(f.matrices[i]);for(const poly of panel.polys)for(const z of [-thickness/2,thickness/2]){const q=poly.map(p=>new THREE.Vector3(...p,z).applyMatrix4(matrix));q.forEach((v,j)=>{const w=q[(j+1)%q.length];add(v.x,v.y);if((v.x-front)*(w.x-front)<0)add(front,v.y+(w.y-v.y)*(front-v.x)/(w.x-v.x));});}});if(!Number.isFinite(min)){min=0;max=0;}return removalClearance(min,max,f.nose,Math.max(0,Math.min(300,setup0.maxNose-f.nose)));};
 const initial=multiStation(model,angles,order,step,0,thickness,feeds[step]??1,shifts[step]??null);
 const result={a,b,last,ca:clearance(a),cb:clearance(b),gaugeStart:gaugeTarget(model,initial,thickness),gaugeEnd:gaugeTarget(model,b,thickness)};cache.set(key,result);if(cache.size>128)cache.delete(cache.keys().next().value);return result;
}
export function multiMotion(model,angles,order,time,thickness,feeds=[],shifts=[]){const step=Math.min(order.length-1,Math.floor(Math.min(time,order.length))),p=Math.min(1,time-step),fraction=Math.max(0,Math.min(1,(p-.15)/.45)),f=multiStation(model,angles,order,step,fraction,thickness,feeds[step]??1,shifts[step]??null),removal=plan(model,angles,order,step,thickness,feeds,shifts),{a,b,last,ca,cb}=removal,gap=ca.gap;
 f.step=step;f.fraction=fraction;f.phase=p<.15?'Approach':p<.6?'Bend':'Ram release';f.clearanceLimited=ca.limited||cb.limited;
 f.nose+=p<.15?gap*(1-smooth(p/.15)):p<.6?0:gap*smooth(Math.min(1,(p-.6)/.15));
 if(p>=.75){const t=(p-.75)/.25,pa=new THREE.Vector3(),pb=new THREE.Vector3(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),scale=new THREE.Vector3();a.placement.decompose(pa,qa,scale);b.placement.decompose(pb,qb,scale);const reach=Math.max(...model.contours[0].map(p=>Math.hypot(...p)))+350,path=removalPose(pa,pb,qa,qb,ca.lift,cb.lift,reach,t,last),u=last?0:smooth(Math.max(0,(t-.4)/.6)),nextGap=last?gap:plan(model,angles,order,step+1,thickness,feeds,shifts).ca.gap;
 f.placement.compose(path.position,path.quaternion,new THREE.Vector3(1,1,1));f.nose=(a.nose+gap)*(1-u)+(b.nose+nextGap)*u;f.phase=path.phase;}
 f.gauge=movingGauge(removal.gaugeStart,removal.gaugeEnd,p,last);f.clearanceLimited ||= f.nose>pressSetup(model.setup).maxNose+.01||f.nose<pressSetup(model.setup).maxNose-300;
 return f;
}
