import {multiFromDXF} from './multi-core.mjs';
import {matchStep} from './multi-step.mjs';
import {studyMulti} from './multi-study.mjs';
// With autoTools, try each shortlisted punch/die pair in ranked order (closest radius first) and
// keep the first whose full sequence is collision-free; otherwise the feasible pair with fewest flags.
function autoStudy(model,d){const trials=[],n=d.autoTools.length;let best=null;
 for(let i=0;i<n;i++){const c=d.autoTools[i];model.setup={...d.setup,punch:c.punch,die:c.die};
  self.postMessage({progress:i/n,stage:`Trying ${c.punch} + ${c.die} (${i+1}/${n})`});
  let r;try{r=studyMulti(model,d.angles,d.thickness,p=>self.postMessage({stage:`${c.punch} + ${c.die} · ${p.stage}`,progress:(i+(p.progress??0))/n}));}catch(e){r={feasible:false,clear:false,events:[],reason:e.message};}
  trials.push({punch:c.punch,die:c.die,radius:c.radius,feasible:r.feasible!==false,clear:!!r.clear,events:r.events?.length??0,reason:r.reason||''});
  if(r.feasible!==false&&(!best||(!best.r.clear&&(r.clear||r.events.length<best.r.events.length))))best={r,c};
  if(best?.r.clear)break;}
 return {best,trials};}
self.onmessage=e=>{try{const d=e.data,model=multiFromDXF(d.dxf,d.units,d.layers);model.setup=d.setup;
 if(d.action==='fit')self.postMessage({ok:true,result:matchStep(model,d.mesh,p=>self.postMessage({progress:p,stage:'Matching STEP faces'}))});
 else if(d.autoTools?.length){const {best,trials}=autoStudy(model,d);
  if(!best)self.postMessage({ok:true,result:{feasible:false,clear:false,order:[],events:[],reason:'None of the shortlisted punch/die pairs gave a die-clear sequence. Try other tools or check the part.',toolTrials:trials}});
  else self.postMessage({ok:true,result:{...best.r,toolChoice:{punch:best.c.punch,die:best.c.die,radius:best.c.radius,target:best.c.target},toolTrials:trials}});}
 else self.postMessage({ok:true,result:studyMulti(model,d.angles,d.thickness,p=>self.postMessage(p))});}catch(e){self.postMessage({ok:false,error:e.message});}};
