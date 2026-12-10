// Peel outer flange bends toward the largest base panel. A bend carrying an
// outer bend must wait for it; independent bends in the same tier may swap.
export function outsideFirst(model){
 const needs=model.bends.map(()=>new Set()),incoming=new Map(model.tree.map(h=>[h.child,h]));
 for(const h of model.tree){let panel=h.parent;while(incoming.has(panel)){const inner=incoming.get(panel);if(inner.bend!==h.bend)needs[inner.bend].add(h.bend);panel=inner.parent;}}
 const levels=[],visiting=new Set();
 function level(id){if(levels[id]!==undefined)return levels[id];if(visiting.has(id))throw Error('Outside-first order is ambiguous for this linked bend network. No automatic order was applied.');visiting.add(id);levels[id]=needs[id].size?1+Math.max(...[...needs[id]].map(level)):0;visiting.delete(id);return levels[id];}
 needs.forEach((_,i)=>level(i));return {levels,requires:needs.map(s=>[...s]),order:model.bends.map((_,i)=>i).sort((a,b)=>levels[a]-levels[b]||a-b)};
}
export function outerCandidates(levels,done){const left=levels.map((_,i)=>i).filter(i=>!done.includes(i)),tier=Math.min(...left.map(i=>levels[i]));return left.filter(i=>levels[i]===tier);}
