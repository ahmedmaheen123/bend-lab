import assert from 'node:assert/strict';
// Per-bend punch change: a narrow C-channel with lips wraps the straight punch on its last bend; the worker
// must try the gooseneck (both mounting directions) on that bend alone and keep it when it lowers the collision.
const msgs=[];globalThis.self={postMessage(m){if(m.ok!==undefined)msgs.push(m);}};
await import('../dist/multi-worker.mjs');
const line=(a,b,l)=>['0','LINE','8',l,'10',a[0],'20',a[1],'11',b[0],'21',b[1]];
const xs=[0,20,60,80,120,140],w=100,pts=[[0,-w],[140,-w],[140,w],[0,w]];
const dxf=['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES',...pts.flatMap((p,i)=>line(p,pts[(i+1)%4],'CUT')),...xs.slice(1,-1).flatMap(x=>line([x,-w],[x,w],'BEND')),'0','ENDSEC','0','EOF',''].join('\n');
self.onmessage({data:{action:'study',dxf,angles:[90,90,90,90],thickness:1.2192,setup:{material:'ss',tensile:600,toolMode:'segmented',segmentSets:2,feedPolicy:'prefer'},autoTools:[{punch:'BIU-011',die:'OZU-051'},{punch:'BIU-233',die:'OZU-051',relieved:true}]}});
const r=msgs.at(-1);assert.ok(r.ok,r.error);const R=r.result;
assert.equal(R.toolChoice.punch,'BIU-011');assert.ok(R.toolChanges?.length===1,'one bend gets a punch change');
const c=R.toolChanges[0];assert.equal(c.punch,'BIU-233');assert.ok(c.after<c.before);assert.equal(R.stepTools[c.bend-1].punch,'BIU-233');
assert.ok(R.events.every(e=>e.step!==c.step||e.punch==='BIU-233'));
console.log(`Punch change verified: step ${c.step} (B${c.bend}) BIU-011 → BIU-233, severity ${c.before} → ${c.after}.`);
