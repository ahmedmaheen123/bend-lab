import {hingeOf} from './hem-ops.mjs';
import {stationFor} from './tool-stations.mjs';
import {Vector3} from './vendor/three.module.js';
import {multiStation} from './multi-motion.mjs';
// Keep every active bend segment under both tools, with 10 mm end margin.
export function diePositions(model,angles,order,step,thickness,feed,length=3060){
 const station=stationFor(model,order[step],feed);if(station){const f=multiStation(model,angles,order,step,0,thickness,feed,0),h=hingeOf(model,order[step]),m=f.placement.clone().multiply(f.matrices[h.parent]),zs=model.bends[order[step]].segments.flatMap(s=>[s.a,s.b]).map(p=>new Vector3(...p,0).applyMatrix4(m).z);return [station.center-(Math.min(...zs)+Math.max(...zs))/2];}
 const f=multiStation(model,angles,order,step,0,thickness,feed),id=order[step],h=hingeOf(model,id),m=f.placement.clone().multiply(f.matrices[h.parent]),zs=model.bends[id].segments.flatMap(s=>[s.a,s.b]).map(p=>new Vector3(...p,0).applyMatrix4(m).z),lo=-length/2+10-Math.min(...zs),hi=length/2-10-Math.max(...zs);
 if(lo>hi)throw Error(`B${id+1} exceeds the supported tool length with the 10 mm end margin.`);
 return [...new Set([Math.max(lo,Math.min(hi,0)),lo,hi].map(n=>Number(n.toFixed(6))))];
}
