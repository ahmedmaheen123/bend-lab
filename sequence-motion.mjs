import {removalPose,removalClearance} from './removal-motion.mjs';
import * as THREE from './vendor/three.module.js';
import {station,profileAt,progressFractions,trialTools,flatLength} from './sequence-core.mjs';
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function cycleState(m,time){
 const end=Math.max(0,Math.min(m.order.length,time)),step=Math.min(m.order.length-1,Math.floor(end)),p=end-step;
 const fraction=Math.max(0,Math.min(1,(p-.15)/.45));
 const phase=p<.15?'Approach':p<.6?'Bend':p<.75?'Ram release':p<.8?'Lift clear of die':p<.85?'Withdraw':step===m.order.length-1?'Complete · part removed':p<.925?'Rotate':p<.975?'Position next bend':'Lower onto die';
 return {step,p,fraction,phase};
}
function pose(g){const h=g.points[0].h,d=g.flip*g.feed.sign,c=Math.cos(h),s=Math.sin(h),matrix=new THREE.Matrix4().set(c,-s*d,0,g.points[0].x,s,c*d,0,g.points[0].y,0,0,d,0,0,0,0,1),q=new THREE.Quaternion().setFromRotationMatrix(matrix);return {q,p:new THREE.Vector3(g.points[0].x,g.points[0].y,0)};}
function clearance(m,g){return removalClearance(Math.min(...g.points.map(p=>p.y))-m.thickness/2,Math.max(...g.points.map(p=>p.y))+m.thickness/2,g.nose,m.machine?.stroke??300);}
export function motionFrame(m,time){
 const state=cycleState(m,time),g=station(m,state.step,state.fraction),from=station(m,state.step,1),ca=clearance(m,from),gap=ca.gap;
 const ramLift=state.p<.15?gap*(1-smooth(state.p/.15)):state.p<.6?0:gap*smooth((state.p-.6)/.15);
 if(state.p>=.75){
  const last=state.step===m.order.length-1,to=last?from:station(m,state.step+1,0),cb=clearance(m,to),nextGap=last?gap:clearance(m,station(m,state.step+1,1)).gap,a=pose(from),b=pose(to),shape=profileAt(m,progressFractions(m,state.step,1)),t=(state.p-.75)/.25;
  const path=removalPose(a.p,b.p,a.q,b.q,ca.lift,cb.lift,flatLength(m)+150,t,last),matrix=new THREE.Matrix4().compose(path.position,path.quaternion,new THREE.Vector3(1,1,1));
  // Keep ram open throughout removal; only approach closes it at the next bend.
  const u=last?0:smooth(Math.max(0,(t-.4)/.6)),nose=(1-u)*(from.nose+gap)+u*(to.nose+nextGap);
  return {...state,phase:path.phase,g,shape,matrix,zSign:1,nose,activeId:-1,clearanceLimited:ca.limited||cb.limited};
 }
 return {...state,g,shape:g,matrix:null,zSign:g.flip*g.feed.sign,nose:g.nose+ramLift,activeId:state.p<.6?g.id:-1,clearanceLimited:ca.limited};
}
