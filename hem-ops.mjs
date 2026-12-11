// Two-step hemming. A bend of 150° or more is split into two press operations on the same bend line:
// 1) pre-bend to 30° included angle (150° rotation) in the acute hemming tool, then
// 2) flatten the remaining rotation (to ~180°) on the flattening surface.
// The flatten step is a separate operation id (hemOf = the pre-bend's id) so it can be sequenced later,
// e.g. pre-bend every hem first and flatten after.
export const HEM_MIN=150,PRE_BEND=150;
export function baseCount(model){return model.bends.filter(b=>b.hemOf===undefined).length;}
export function applyHems(model,angles){
 const n=baseCount(model),full=angles.slice(0,n);
 for(let p=n;p<model.bends.length;p++){const k=model.bends[p].hemOf;if(Number.isFinite(angles[p])&&Number.isFinite(full[k]))full[k]+=angles[p];}
 model.bends=model.bends.slice(0,n);model.hems=[];
 const out=[...full];
 full.forEach((a,k)=>{if(!Number.isFinite(a)||Math.abs(a)<HEM_MIN)return;const s=Math.sign(a);out[k]=s*PRE_BEND;model.bends.push({...model.bends[k],hemOf:k,flatten:true});out.push(s*Math.max(1,Math.abs(a)-PRE_BEND));model.hems.push({bend:k,flatten:model.bends.length-1,total:a});});
 return out;
}
export function isFlatten(model,id){return model.bends[id]?.flatten===true;}
export function hingeOf(model,id){const base=model.bends[id]?.hemOf??id;return model.tree.find(h=>h.bend===base);}
