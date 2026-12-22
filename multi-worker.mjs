import {applyHems} from './hem-ops.mjs';
import {multiFromDXF} from './multi-core.mjs';
import {matchStep} from './multi-step.mjs';
import {studyMulti,checkSequence} from './multi-study.mjs';
import {dies,tool} from './tool-library.mjs';
// With autoTools, try each shortlisted punch/die pair in ranked order (closest radius first) and
// keep the first whose full sequence is collision-free; otherwise the feasible pair with fewest flags.
// Forming collisions (during the stroke) are far worse than a punch that is only trapped on ram release:
// a part wrapped around a gooseneck is normally slid off the end of the tool, so those rank much better.
const releaseOnly=e=>e.phase==='Ram release'&&e.hits.every(h=>h==='Punch');
// Least collision first; ties broken by how long the part stays in collision (sampled stroke fraction) = collision extent.
const severity=r=>r.feasible===false?1e9:(r.warnings?.length?10000*r.warnings.length:0)+(r.events||[]).reduce((s,e)=>s+(releaseOnly(e)?1:e.hits.some(h=>h==='Die'||h==='Opening / stroke limit')?1000:100)+(e.samples??0)*.5+(e.hits.length-1)*20,0);
function autoStudy(model,d){const trials=[],base=d.autoTools.flatMap(c=>(c.relieved?[{...c,flip:false},{...c,flip:true}]:[{...c,flip:false}]).flatMap(v=>c.hornPunch?[{...v,horns:false},{...v,horns:true}]:[{...v,horns:!!d.setup?.horns&&!!c.hornPunch}])),list=[...base];let best=null,tallTried=false;
 // A flange hanging down onto the lower holder (or a finger with no room beside a low die) needs a TALLER die, not another
 // punch: once the shortlist is done, try the least-colliding punches again on the taller die of the nearest V-opening.
 const addTall=()=>{if(tallTried||!best||best.r.clear)return;tallTried=true;if(!(best.r.events||[]).some(e=>e.hits.some(h=>/lower holder|lower bed|would hit the die/i.test(h))))return;
  const die=tool(best.c.die);if(!die)return;const tall=dies.filter(x=>!x.special&&x.H>die.H+5&&Math.abs(x.V-die.V)<=2).sort((a,b)=>Math.abs(a.V-die.V)-Math.abs(b.V-die.V)||(b.V-a.V))[0];if(!tall||list.some(c=>c.die===tall.code&&c.punch===best.c.punch&&!!c.flip===!!best.c.flip))return;
  const seen=new Set(),bad=/force|tool angle/;for(const t of [...trials].sort((a,b)=>a.sev-b.sev)){const k=t.punch+'|'+!!t.flip;if(seen.has(k)||t.horns||bad.test(t.why||'')||t.die!==die.code&&t.punch!==best.c.punch)continue;seen.add(k);const src=base.find(c=>c.punch===t.punch&&!!c.flip===!!t.flip);if(src&&!list.some(c=>c.die===tall.code&&c.punch===t.punch&&!!c.flip===!!t.flip))list.push({...src,die:tall.code,horns:false,fallback:false,tallDie:true});if(seen.size>=4)break;}};
 for(let i=0;i<list.length||(addTall(),i<list.length);i++){const c=list[i],n=list.length;if(c.fallback&&best&&best.sev<1000)continue;const label=`${c.punch}${c.relieved?(c.flip?' (reversed)':' (normal)'):''}${c.horns?' with horn pieces':''} + ${c.die}`;model.setup={...d.setup,runAnyway:true,punch:c.punch,die:c.die,punchFlip:c.flip,horns:!!c.horns,hornLayout:c.horns?(d.setup?.hornLayout||'gap'):d.setup?.hornLayout};
  self.postMessage({progress:i/n,stage:`Trying ${label} (${i+1}/${n})`});
  let r;try{r=d.action==='recheck'?checkSequence(model,d.angles,d.order,d.feeds,d.shifts,d.thickness):studyMulti(model,d.angles,d.thickness,p=>self.postMessage({stage:`${label} · ${p.stage}`,progress:(i+(p.progress??0))/n}));}catch(e){r={feasible:false,clear:false,events:[],reason:e.message};}
  const sev=severity(r);const why=(r.warnings||[]).length?r.warnings.map(w=>/force/i.test(w)?'force over the limit':/angle/i.test(w)?'tool angle':'die/opening hit').join(', '):/opening|stroke/i.test(r.reason||'')?'opening/stroke limit':/force|line-load/i.test(r.reason||'')?'force over the limit':/angle/i.test(r.reason||'')?'tool angle':r.feasible===false?'no die-clear path':'';trials.push({why,sev,horns:!!c.horns,fallback:!!c.fallback,punch:c.punch,die:c.die,flip:c.flip,relieved:!!c.relieved,label,radius:c.radius,feasible:r.feasible!==false,clear:!!r.clear,events:r.events?.length??0,slideOff:r.feasible!==false&&!r.clear&&sev<100,warn:(r.warnings||[]).length>0,reason:r.reason||''});
  if(r.feasible!==false&&(!best||(!best.r.clear&&(r.clear||sev<best.sev))))best={r,c,sev};
  if(best?.r.clear)break;}
 return {best,trials};}
// Punch change per bend: for each flagged step, try the other shortlisted punches (same die) on that step alone and keep
// a change only when it clearly lowers that step's collision severity. Then re-check the whole sequence with the changes.
function refineStepTools(model,d,best,trials=[]){const bad=new Set(trials.filter(t=>/force|tool angle/.test(t.why||'')).map(t=>t.punch+'|'+!!t.flip));if(best.r.clear||!best.r.events?.length)return best;const setup={...d.setup,runAnyway:true,punch:best.c.punch,die:best.c.die,punchFlip:best.c.flip,horns:!!best.c.horns,hornLayout:best.c.horns?(d.setup?.hornLayout||'gap'):d.setup?.hornLayout};
 const seen=new Set([best.c.punch+'|'+!!best.c.flip]),alts=d.autoTools.flatMap(c=>c.relieved?[{...c,flip:false},{...c,flip:true}]:[{...c,flip:false}]).filter(c=>{const k=c.punch+'|'+!!c.flip;if(seen.has(k)||bad.has(k))return false;seen.add(k);return true;}).sort((a,b)=>(a.punch===best.c.punch?0:1)-(b.punch===best.c.punch?0:1)||(b.relieved?1:0)-(a.relieved?1:0)).slice(0,5);if(!alts.length)return best;
 const r0=best.r,stepTools={},changes=[];
 for(const ev of r0.events){const step=ev.step-1,bend=r0.order[step],cur=severity({events:[ev]});if(cur<100)continue;let pick=null,pickSev=cur;
  for(const c of alts){self.postMessage({stage:`Step ${ev.step} · B${bend+1}: trying ${c.punch}${c.relieved?(c.flip?' (reversed)':' (normal)'):''}`});model.setup=setup;let r;try{r=checkSequence(model,d.angles,r0.order,r0.feeds,r0.shifts,d.thickness,{stepTools:{[bend]:{punch:c.punch,punchFlip:!!c.flip,horns:false}},only:new Set([step])});}catch(e){continue;}
   const sv=severity({events:r.events});if(sv<pickSev-4){pick=c;pickSev=sv;}if(pickSev<100)break;}
  if(pick){stepTools[bend]={punch:pick.punch,punchFlip:!!pick.flip,horns:false};changes.push({step:ev.step,bend:bend+1,punch:pick.punch,flip:!!pick.flip,relieved:!!pick.relieved,before:cur,after:pickSev});}}
 if(!changes.length)return best;model.setup=setup;const full=checkSequence(model,d.angles,r0.order,r0.feeds,r0.shifts,d.thickness,{stepTools});
 if(severity(full)>=best.sev)return best;
 return {...best,sev:severity(full),r:{...r0,events:full.events,warnings:full.warnings,clear:full.clear,dieClear:full.dieClear,stepTools,toolChanges:changes}};}
// When every pair failed for one and the same reason (e.g. not enough tool length), say that instead of a generic list.
const sameReason=t=>t.length&&t[0].reason&&t.every(x=>x.reason===t[0].reason)?t[0].reason:'';
self.onmessage=e=>{try{const d=e.data,model=multiFromDXF(d.dxf,d.units,d.layers);model.setup=d.setup;if((d.action==='study'||d.action==='recheck')&&Array.isArray(d.angles))d.angles=applyHems(model,d.angles);
 if(d.action==='fit')self.postMessage({ok:true,result:matchStep(model,d.mesh,p=>self.postMessage({progress:p,stage:'Matching STEP faces'}))});
 else if(d.autoTools?.length){let {best,trials}=autoStudy(model,d);if(best&&d.setup?.stepTools!==false)best=refineStepTools(model,d,best,trials);
  if(!best)self.postMessage({ok:true,result:{feasible:false,clear:false,order:[],events:[],reason:sameReason(trials)||'Blocked with every punch/die pair tried, including the lowest tool stacks. Reasons per pair are listed under Tool choice. Common causes: tall flanges that exceed the opening (check the lower holder height), or force over the limit.',toolTrials:trials}});
  else self.postMessage({ok:true,result:{...best.r,toolChoice:{horns:!!best.c.horns,severity:best.sev,slideOff:!best.r.clear&&best.sev<100,punch:best.c.punch,die:best.c.die,flip:!!best.c.flip,relieved:!!best.c.relieved,radius:best.c.radius,target:best.c.target},toolTrials:trials}});}
 else if(d.action==='recheck'){model.setup={...d.setup,runAnyway:true};self.postMessage({ok:true,result:checkSequence(model,d.angles,d.order,d.feeds,d.shifts,d.thickness)});}
 else{model.setup={...d.setup,runAnyway:true};self.postMessage({ok:true,result:studyMulti(model,d.angles,d.thickness,p=>self.postMessage(p))});}}catch(e){self.postMessage({ok:false,error:e.message});}};
