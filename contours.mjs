export function closedContours(segments){
 const tolerance=.002,nodes=new Map(),edges=[],buckets=new Map();
 const key=p=>{
  const x=Math.floor(p[0]/tolerance),y=Math.floor(p[1]/tolerance);
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const id of buckets.get(`${x+dx},${y+dy}`)||[]){const q=nodes.get(id).p;if(Math.hypot(p[0]-q[0],p[1]-q[1])<=tolerance)return id;}
  const id=nodes.size,cell=`${x},${y}`;nodes.set(id,{p,edges:[]});if(!buckets.has(cell))buckets.set(cell,[]);buckets.get(cell).push(id);return id;
 };
 for(const {a,b} of segments){const ka=key(a),kb=key(b);if(ka===kb)continue;const i=edges.length;edges.push([ka,kb]);nodes.get(ka).edges.push(i);nodes.get(kb).edges.push(i);}
 if([...nodes.values()].some(n=>n.edges.length!==0&&n.edges.length!==2))throw Error('Cut contours must be closed and non-branching to preserve holes in animation.');
 const used=new Set(),loops=[];
 for(let e=0;e<edges.length;e++){if(used.has(e))continue;const start=edges[e][0],loop=[];let k=start;
 do{const n=nodes.get(k);loop.push(n.p);const edge=n.edges.find(i=>!used.has(i));if(edge===undefined)throw Error('Invalid cut contour.');used.add(edge);k=edges[edge].find(x=>x!==k);}while(k!==start);
 if(loop.length>=3)loops.push(loop);
 }
 const area=l=>Math.abs(l.reduce((s,p,i)=>{const q=l[(i+1)%l.length];return s+p[0]*q[1]-q[0]*p[1];},0)/2);
 loops.sort((a,b)=>area(b)-area(a));return loops;
}
