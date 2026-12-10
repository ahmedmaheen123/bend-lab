import {multiFromDXF} from './multi-core.mjs';
import {matchStep} from './multi-step.mjs';
import {studyMulti} from './multi-study.mjs';
self.onmessage=e=>{try{const d=e.data,model=multiFromDXF(d.dxf,d.units,d.layers);model.setup=d.setup;if(d.action==='fit')self.postMessage({ok:true,result:matchStep(model,d.mesh,p=>self.postMessage({progress:p,stage:'Matching STEP faces'}))});else self.postMessage({ok:true,result:studyMulti(model,d.angles,d.thickness,p=>self.postMessage(p))});}catch(e){self.postMessage({ok:false,error:e.message});}};
