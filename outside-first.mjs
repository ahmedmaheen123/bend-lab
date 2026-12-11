import {detectHandBends} from './hand-bend.mjs';
// The base is the most central panel (fewest bends to the farthest flange), largest area on a tie, so a
// big side flange is never mistaken for the base. Outer flange bends are peeled toward it.
function centredTree(model){
 if(!(model.hinges??[]).length||!model.panels)return model.tree;
 const n=model.panels.length,adj=Array.from({length:n},()=>[]);for(const h of model.hinges??[]){const [a,b]=h.panels;adj[a].push([b,h.bend]);adj[b].push([a,h.bend]);}
 const bfs=root=>{const dist=new Array(n).fill(-1),tree=[];dist[root]=0;const q=[root];for(let i=0;i<q.length;i++){const u=q[i];for(const [v,bend] of adj[u])if(dist[v]<0){dist[v]=dist[u]+1;q.push(v);tree.push({parent:u,child:v,bend});}}return {dist,tree};};
 let best=null;for(let r=0;r<n;r++){const {dist,tree}=bfs(r),ecc=Math.max(...dist),area=model.panels[r].area??0;if(!best||ecc<best.ecc||(ecc===best.ecc&&area>best.area+1e-6))best={r,ecc,area,tree};}
 return best.tree;
}
// Peel outer flange bends toward the base panel. A bend carrying an
// outer bend must wait for it; independent bends in the same tier may swap.
export function outsideFirst(model){
 const tree=centredTree(model),hand=handBends(model),needs=model.bends.map(()=>new Set()),incoming=new Map(tree.map(h=>[h.child,h]));
 // Hand bends are formed by the operator: they neither wait for outer bends nor hold inner ones back.
 for(const h of tree){if(hand.has(h.bend))continue;let panel=h.parent;while(incoming.has(panel)){const inner=incoming.get(panel);if(inner.bend!==h.bend&&!hand.has(inner.bend))needs[inner.bend].add(h.bend);panel=inner.parent;}}
 const levels=[],visiting=new Set();
 function level(id){if(levels[id]!==undefined)return levels[id];if(visiting.has(id))throw Error('Outside-first order is ambiguous for this linked bend network. No automatic order was applied.');visiting.add(id);levels[id]=needs[id].size?1+Math.max(...[...needs[id]].map(level)):0;visiting.delete(id);return levels[id];}
 needs.forEach((_,i)=>level(i));const base=model.bends.map((_,i)=>i).filter(i=>model.bends[i].hemOf===undefined).sort((a,b)=>levels[a]-levels[b]||a-b),hb=model.contours?handBends(model):new Map(),ordered=[...base.filter(i=>!hb.has(i)),...base.filter(i=>hb.has(i))],order=ordered.flatMap(i=>[i,...model.bends.map((b,j)=>j).filter(j=>model.bends[j].hemOf===i)]);return {levels,requires:needs.map(s=>[...s]),order};
}
export function handBends(model){if(!model.handBends)model.handBends=model.contours&&model.bends?detectHandBends(model):new Map();return model.handBends;}
// Operations that do not follow the outside-first tiers: hand bends, and hem flatten steps (after their pre-bend).
export function freeOps(model){const m=new Map(handBends(model));model.bends.forEach((b,i)=>{if(b.hemOf!==undefined)m.set(i,{flattenOf:b.hemOf});});return m;}
// Press bends go tier by tier (outside first); hand bends may go at any step.
export function outerCandidates(levels,done,hand=new Map()){const left=levels.map((_,i)=>i).filter(i=>!done.includes(i)),press=left.filter(i=>!hand.has(i)),tier=Math.min(...press.map(i=>levels[i]));return [...press.filter(i=>levels[i]===tier),...left.filter(i=>hand.has(i))];}
