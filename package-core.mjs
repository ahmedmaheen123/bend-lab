import {normalizeNativeDXF} from './native-dxf.mjs';
export function readPackage(text){
 const p=JSON.parse(text);if(p.format!=='bend-lab-package'||p.version!==1)throw Error('Choose a Bend Lab v1 .bend package exported by the CAD converter.');
 const decode=x=>{if(typeof x!=='string')throw Error('Package is missing geometry.');return Uint8Array.from(atob(x),c=>c.charCodeAt(0));};
 const step=decode(p.stepBase64);let dxf=decode(p.dxfBase64);
 if(step.length>20*1024*1024||dxf.length>5*1024*1024)throw Error('Package exceeds the 20 MB STEP / 5 MB DXF limits.');
 if(!new TextDecoder().decode(step.slice(0,512)).includes('ISO-10303-21'))throw Error('Package does not contain a text STEP model.');
 if(p.bendDxfBase64!==undefined){
  const bends=decode(p.bendDxfBase64);if(bends.length>5*1024*1024)throw Error('Bend DXF exceeds 5 MB.');
  dxf=new TextEncoder().encode(normalizeNativeDXF(new TextDecoder().decode(dxf),new TextDecoder().decode(bends),p.dxfUnits));p.dxfUnits='mm';p.bendLayers=['IV_BEND'];
 }
 return {step,dxf,dxfUnits:["mm","inch"].includes(p.dxfUnits)?p.dxfUnits:"auto",bendLayers:Array.isArray(p.bendLayers)&&p.bendLayers.every(x=>typeof x==="string")?p.bendLayers:null};
}

export function createPackage(step,dxf,dxfUnits="auto",bendLayers=null){
 const encode=bytes=>{let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(binary);};
 const result=JSON.stringify({format:'bend-lab-package',version:1,dxfUnits,bendLayers,stepBase64:encode(step),dxfBase64:encode(dxf)});
 readPackage(result);
 return result;
}
