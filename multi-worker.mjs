import {multiFromDXF} from './multi-core.mjs';
import {matchStep} from './multi-step.mjs';
import {studyMulti} from './multi-study.mjs';
// With autoTools, try each shortlisted punch/die pair in ranked order (closest radius first) and
// keep the first whose full sequence is collision-free; otherwise the feasible pair with fewest flags.
// Forming collisions (during the stroke) are far worse than a punch that is only trapped on ram release:
// a part wrapped around a gooseneck is normally slid off the end of the tool, so those rank much better.
const releaseOnly=e=>e.phase==='Ram release'&&e.hits.every(h=>h==='Punch');
const severity=r=>(r.events||[]).reduce((s,e)=>s+(releaseOnly(e)?1:100),0);
function autoStudy(model,d){const trials=[],list=d.autoTools.flatMap(c=>c.relieved?[{...c,flip:false},{...c,flip:true}]:[{...c,flip:false}]),n=list.length;let best=null;
 for(let i=0;i<n;i++){const c=list[i],label=`${c.punch}${c.relieved?(c.flip?' (reversed)':' (normal)'):''} + ${c.die}`;model.setup={...d.setup,punch:c.punch,die:c.die,punchFlip:c.flip};
  self.postMessage({progress:i/n,stage:`Trying ${label} (${i+1}/${n})`});
  let r;try{r=studyMulti(model,d.angles,d.thickness,p=>self.postMessage({stage:`${label} · ${p.stage}`,progress:(i+(p.progress??0))/n}));}catch(e){r={feasible:false,clear:false,events:[],reason:e.message};}
  const sev=severity(r);trials.push({punch:c.punch,die:c.die,flip:c.flip,relieved:!!c.relieved,label,radius:c.radius,feasible:r.feasible!==false,clear:!!r.clear,events:r.events?.length??0,slideOff:r.feasible!==false&&!r.clear&&sev<100,reason:r.reason||''});
  if(r.feasible!==false&&(!best||(!best.r.clear&&(r.clear||sev<best.sev))))best={r,c,sev};
  if(best?.r.clear)break;}
 return {best,trials};}
self.onmessage=e=>{try{const d=e.data,model=multiFromDXF(d.dxf,d.units,d.layers);model.setup=d.setup;
 if(d.action==='fit')self.postMessage({ok:true,result:matchStep(model,d.mesh,p=>self.postMessage({progress:p,stage:'Matching STEP faces'}))});
 else if(d.autoTools?.length){const {best,trials}=autoStudy(model,d);
  if(!best)self.postMessage({ok:true,result:{feasible:false,clear:false,order:[],events:[],reason:'None of the shortlisted punch/die pairs gave a die-clear sequence. Try other tools or check the part.',toolTrials:trials}});
  else self.postMessage({ok:true,result:{...best.r,toolChoice:{slideOff:!best.r.clear&&best.sev<100,punch:best.c.punch,die:best.c.die,flip:!!best.c.flip,relieved:!!best.c.relieved,radius:best.c.radius,target:best.c.target},toolTrials:trials}});}
 else self.postMessage({ok:true,result:studyMulti(model,d.angles,d.thickness,p=>self.postMessage(p))});}catch(e){self.postMessage({ok:false,error:e.message});}};
