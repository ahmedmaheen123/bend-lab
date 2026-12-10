import {outerCandidates} from './outside-first.mjs';
import {screenOrder,trialTools,machineSpec,feedForBend} from './sequence-core.mjs?v=dfm-8';
// Bounded beam search. The geometry of a trial step depends on the formed set,
// active bend and feed direction. Cache by that state, independent of order history.
export function study(model,progress=()=>{}){
 const n=model.angles.length,ids=Array.from({length:n},(_,i)=>i),cache=new Map(),levels=ids.map(i=>Math.min(i,n-1-i));let evaluated=0,beam=[{order:[],feedOverrides:{},flags:0,handling:0,issues:[]}];
 for(let depth=0;depth<n;depth++){
  const next=[];
  for(const state of beam)for(const id of outerCandidates(levels,state.order))for(const feed of [feedForBend({...model,feedOverrides:{}},id).sign]){
   const mask=state.order.reduce((v,i)=>v|(1<<i),0),key=`${mask}:${id}:${feed}`;
   let issues=cache.get(key);
   if(!issues){const order=[...state.order,id,...ids.filter(i=>i!==id&&!state.order.includes(i))];issues=screenOrder({...model,checkGauge:false,feedOverrides:{[id]:feed}},order,depth).flatMap(x=>x.reasons);cache.set(key,issues);evaluated++;}
   const prev=state.order.at(-1),turn=prev===undefined?0:Number(Math.sign(model.angles[prev])!==Math.sign(model.angles[id]))+Number(state.feedOverrides[prev]!==feed);
   next.push({order:[...state.order,id],feedOverrides:{...state.feedOverrides,[id]:feed},flags:state.flags+issues.length,handling:state.handling+turn,issues:[...state.issues,...(issues.length?[{step:depth+1,bend:id,reasons:issues}]:[])]});
  }
  next.sort((a,b)=>a.flags-b.flags||a.handling-b.handling||a.order.join(',').localeCompare(b.order.join(',')));
  beam=next.slice(0,24);progress({depth:depth+1,total:n,evaluated});
 }
 const t=trialTools(model),limits=[];
 if(Math.max(...(model.bendWidths||[model.width]))>Math.min(t.length,model.machine?.length??machineSpec.length))limits.push('Bend length exceeds assumed tool or machine length.');
 if(model.radii.some(r=>r<t.punchR-.002))limits.push('Part inside radius is smaller than the assumed punch radius.');
 if(t.v/model.thickness<6)limits.push('Narrow V-opening relative to thickness; verify tooling suitability.');
 return {method:'Beam search; 24 retained candidates per depth; outside bends first then inward; longer developed side toward operator; 11 sampled positions per bend',evaluated,alternatives:beam.slice(0,3),limits,tool:t,machine:model.machine??machineSpec,limitations:['Parallel common-section approximation only.','No backgauge checks.','Machine body, insertion/removal paths, springback and tool load rating are not verified.','Sampled overlap checks can miss collisions; not a production approval.']};
}
