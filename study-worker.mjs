import {study} from './study-core.mjs';
onmessage=e=>{try{postMessage({done:true,result:study(e.data,p=>postMessage({progress:p}))});}catch(e){postMessage({error:e.message});}};
