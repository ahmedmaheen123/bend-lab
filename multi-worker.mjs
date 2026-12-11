import {applyHems} from './hem-ops.mjs';
import {multiFromDXF} from './multi-core.mjs';
import {matchStep} from './multi-step.mjs';
import {studyMulti,checkSequence} from './multi-study.mjs';
// With autoTools, try each shortlisted punch/die pair in ranked order (closest radius first) and
// keep the first whose full sequence is collision-free; otherwise the feasible pair with fewest flags.
// Forming collisions (during the stroke) are far worse than a punch that is only trapped on ram release:
// a part wrapped around a gooseneck is normally slid off the end of the tool, so those rank much better.
const releaseOnly=e=>e.phase==='Ram release'&&e.hits.every(h=>h==='Punch');
// Least collision first; ties broken by how long the part stays in collision (sampled stroke fraction) = collision extent.
const severity=r=>r.feasible===false?1e9:(r.warnings?.length?10000*r.warnings.length:0)+(r.events||[]).reduce((s,e)=>s+(releaseOnly(e)?1:e.hits.some(h=>h==='Die'||h==='Opening / stroke limit')?1000:100)+(e.samples??0)*.5+(e.hits.length-1)*20,0);
function autoStudy(model,d){const trials=[],list=d.autoTools.flatMap(c=>(c.relieved?[{...c,flip:false},{...c,flip:true}]:[{...c,flip:false}]).flatMap(v=>c.hornPunch?[{...v,horns:false},{...v,horns:true}]:[{...v,horns:!!d.setup?.horns&&!!c.hornPunch}])),n=list.length;let best=null;
 for(let i=0;i<n;i++){const c=list[i];if(c.fallback&&best&&best.sev<1000)break;const label=`${c.punch}${c.relieved?(c.flip?' (reversed)':' (normal)'):''}${c.horns?' with horn pieces':''} + ${c.die}`;model.setup={...d.setup,runAnyway:true,punch:c.punch,die:c.die,punchFlip:c.flip,horns:!!c.horns,hornLayout:c.horns?(d.setup?.hornLayout||'gap'):d.setup?.hornLayout};
  self.postMessage({progress:i/n,stage:`Trying ${label} (${i+1}/${n})`});
  let r;try{r=d.action==='recheck'?checkSequence(model,d.angles,d.order,d.feeds,d.shifts,d.thickness):studyMulti(model,d.angles,d.thickness,p=>self.postMessage({stage:`${label} · ${p.stage}`,progress:(i+(p.progress??0))/n}));}catch(e){r={feasible:false,clear:false,events:[],reason:e.message};}
  const sev=severity(r);const why=(r.warnings||[]).length?r.warnings.map(w=>/force/i.test(w)?'force over the limit':/angle/i.test(w)?'tool angle':'die/opening hit').join(', '):/opening|stroke/i.test(r.reason||'')?'opening/stroke limit':/force|line-load/i.test(r.reason||'')?'force over the limit':/angle/i.test(r.reason||'')?'tool angle':r.feasible===false?'no die-clear path':'';trials.push({why,sev,horns:!!c.horns,fallback:!!c.fallback,punch:c.punch,die:c.die,flip:c.flip,relieved:!!c.relieved,label,radius:c.radius,feasible:r.feasible!==false,clear:!!r.clear,events:r.events?.length??0,slideOff:r.feasible!==false&&!r.clear&&sev<100,warn:(r.warnings||[]).length>0,reason:r.reason||''});
  if(r.feasible!==false&&(!best||(!best.r.clear&&(r.clear||sev<best.sev))))best={r,c,sev};
  if(best?.r.clear)break;}
 return {best,trials};}
self.onmessage=e=>{try{const d=e.data,model=multiFromDXF(d.dxf,d.units,d.layers);model.setup=d.setup;if((d.action==='study'||d.action==='recheck')&&Array.isArray(d.angles))d.angles=applyHems(model,d.angles);
 if(d.action==='fit')self.postMessage({ok:true,result:matchStep(model,d.mesh,p=>self.postMessage({progress:p,stage:'Matching STEP faces'}))});
 else if(d.autoTools?.length){const {best,trials}=autoStudy(model,d);
  if(!best)self.postMessage({ok:true,result:{feasible:false,clear:false,order:[],events:[],reason:'Blocked with every punch/die pair tried, including the lowest tool stacks. Reasons per pair are listed under Tool choice. Common causes: tall flanges that exceed the opening (check the lower holder height), or force over the limit.',toolTrials:trials}});
  else self.postMessage({ok:true,result:{...best.r,toolChoice:{horns:!!best.c.horns,severity:best.sev,slideOff:!best.r.clear&&best.sev<100,punch:best.c.punch,die:best.c.die,flip:!!best.c.flip,relieved:!!best.c.relieved,radius:best.c.radius,target:best.c.target},toolTrials:trials}});}
 else if(d.action==='recheck'){model.setup={...d.setup,runAnyway:true};self.postMessage({ok:true,result:checkSequence(model,d.angles,d.order,d.feeds,d.shifts,d.thickness)});}
 else{model.setup={...d.setup,runAnyway:true};self.postMessage({ok:true,result:studyMulti(model,d.angles,d.thickness,p=>self.postMessage(p))});}}catch(e){self.postMessage({ok:false,error:e.message});}};
