import {Vector3} from './vendor/three.module.js';
import {gaugeTarget,supportRank} from './multi-gauge.mjs';
import {multiStation} from './multi-motion.mjs';
// Developed reach perpendicular to the active bend, not the length of the bend.
// Machine X < 0 is the operator/support side; X > 0 enters the rear housing.
const cache=new WeakMap();
// One hand on the operator side is enough: the part may go either way round as long as the portion outside the
// machine is at least the hand-grip length (default 1 in). Below that, the longer side must face the operator.
export function handGrip(model){const g=Number(model.setup?.minHandGrip);return Number.isFinite(g)&&g>0?g:25.4;}
export function operatorFeed(model,angles,id){
 let records=cache.get(model);if(!records){records=new Map();cache.set(model,records);}const key=`${id}:${Math.sign(angles[id])}`;if(records.has(key))return records.get(key);
 const order=[id,...model.bends.map((_,i)=>i).filter(i=>i!==id)],frame=multiStation(model,angles.map(a=>Number.isFinite(a)?a:0),order,0,0,1,1);let lo=0,hi=0;
 for(const p of model.contours[0]){const x=new Vector3(p[0],p[1],0).applyMatrix4(frame.placement).x;lo=Math.min(lo,x);hi=Math.max(hi,x);}
 const a=-lo,b=hi,tied=Math.abs(a-b)<=.05,sign=a>=b?1:-1,grip=handGrip(model),both=Math.min(a,b)>=grip,result={sign,tied,frontLength:Math.max(a,b),rearLength:Math.min(a,b),allowed:tied||both?[1,-1]:[sign]};records.set(key,result);return result;
}
export function operatorMode(model){return model.setup?.feedPolicy??(model.setup?.preferLongOperator===false?'either':'prefer');}
// A per-bend orientation chosen by the user wins over the automatic choice.
export function feedOverride(model,angles,id){const o=model.setup?.feedOverride?.[id];if(!o||o==='auto')return null;const s=operatorFeed(model,angles,id);return o==='op'||o==='A'?(s.tied?1:s.sign):(s.tied?-1:-s.sign);}
export function allowedFeeds(model,angles,id){const o=feedOverride(model,angles,id);if(o)return [o];return operatorMode(model)==='require'?operatorFeed(model,angles,id).allowed:[1,-1];}
export function operatorWarning(model,angles,id,feed){const s=operatorFeed(model,angles,id),front=s.tied||feed===s.sign?s.frontLength:s.rearLength,g=handGrip(model);return front<g?`Only ${(front/25.4).toFixed(2)} in outside the machine — less than ${(g/25.4).toFixed(2)} in for one hand to hold.`:'';}
export function operatorFeeds(model,angles,order,thickness=3.175){return order.map((id,step)=>{const preferred=operatorFeed(model,angles,id).sign;return allowedFeeds(model,angles,id).map(feed=>({feed,rank:supportRank(gaugeTarget(model,multiStation(model,angles,order,step,0,thickness,feed),thickness))})).sort((a,b)=>a.rank-b.rank||(model.setup?.preferLongOperator!==false?Number(a.feed!==preferred)-Number(b.feed!==preferred):0))[0].feed;});}
