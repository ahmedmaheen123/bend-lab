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
 const tree=centredTree(model),needs=model.bends.map(()=>new Set()),incoming=new Map(tree.map(h=>[h.child,h]));
 for(const h of tree){let panel=h.parent;while(incoming.has(panel)){const inner=incoming.get(panel);if(inner.bend!==h.bend)needs[inner.bend].add(h.bend);panel=inner.parent;}}
 const levels=[],visiting=new Set();
 function level(id){if(levels[id]!==undefined)return levels[id];if(visiting.has(id))throw Error('Outside-first order is ambiguous for this linked bend network. No automatic order was applied.');visiting.add(id);levels[id]=needs[id].size?1+Math.max(...[...needs[id]].map(level)):0;visiting.delete(id);return levels[id];}
 needs.forEach((_,i)=>level(i));return {levels,requires:needs.map(s=>[...s]),order:model.bends.map((_,i)=>i).sort((a,b)=>levels[a]-levels[b]||a-b)};
}
export function outerCandidates(levels,done){const left=levels.map((_,i)=>i).filter(i=>!done.includes(i)),tier=Math.min(...left.map(i=>levels[i]));return left.filter(i=>levels[i]===tier);}
