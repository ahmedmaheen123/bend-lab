import {recognizePair} from './paired-core.mjs?v=dfm-8';
self.onmessage=e=>{try{self.postMessage({ok:true,result:recognizePair(e.data.flat,e.data.meshes)});}catch(err){self.postMessage({ok:false,error:err.message||'The file pair could not be matched.'});}};
