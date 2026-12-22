import assert from 'node:assert/strict';
// Everyday designs run through the same tool search as the app. Guards against false alarms and against missed collisions.
const msgs=[];globalThis.self={postMessage(m){if(m.ok!==undefined)msgs.push(m);}};
await import('../dist/multi-worker.mjs');
const line=(a,b,l)=>['0','LINE','8',l,'10',a[0],'20',a[1],'11',b[0],'21',b[1]];
const dxf=(o,b)=>['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES',...o.flatMap((p,i)=>line(p,o[(i+1)%o.length],'CUT')),...b.flatMap(s=>line(...s,'BEND')),'0','ENDSEC','0','EOF',''].join('\n');
const strip=(xs,w)=>dxf([[xs[0],0],[xs.at(-1),0],[xs.at(-1),w],[xs[0],w]],xs.slice(1,-1).map(x=>[[x,0],[x,w]]));
const box=(L,W,h)=>dxf([[h,0],[h+L,0],[h+L,h],[2*h+L,h],[2*h+L,h+W],[h+L,h+W],[h+L,2*h+W],[h,2*h+W],[h,h+W],[0,h+W],[0,h],[h,h]],[[[h,h],[h,h+W]],[[h+L,h],[h+L,h+W]],[[h,h],[h+L,h]],[[h,h+W],[h+L,h+W]]]);
const run=(d,angles,thickness,tools)=>{msgs.length=0;self.onmessage({data:{action:'study',dxf:d,angles:[...angles],thickness,setup:{material:'ss',tensile:700,toolMode:'segmented',segmentSets:2,hornLayout:'ends',feedPolicy:'require',preferLongOperator:true},autoTools:tools.map(([punch,die,relieved])=>({punch,die,relieved:!!relieved}))}});const r=msgs.at(-1);assert.ok(r.ok,r.error);return r.result;};
// 1. The sheet hanging in front of the machine never passes under the punch: a 25 mm tray and an 80 mm box have enough opening.
for(const h of [25,80]){const r=run(box(300,200,h),[90,90,90,90],1.52,[['BIU-022','OZU-062']]);assert.ok(r.clear,`${h} mm box: `+JSON.stringify(r.events));}
// 2. A box deeper than the opening allows must still be flagged.
{const r=run(box(300,250,150),[90,90,90,90],1.9,[['BIU-022','OZU-052']]);assert.ok(!r.clear&&r.events.some(e=>e.hits.some(h=>/Opening|clamp|ram/.test(h))),'150 mm deep box stays flagged');}
// 3. Joggle: the hanging flange hits the lower holder on a 55 mm die; the search moves to a 100 mm die by itself.
{const r=run(strip([0,60,75,155],200),[90,-90],1.52,[['BIU-036','OZU-062']]);assert.ok(r.clear,JSON.stringify(r.events));assert.equal(r.toolChoice.die,'OZU-352');assert.ok(r.toolTrials[0].events>0);}
// 4. Reasons are the real ones.
{const r=run(strip([0,15,65,215,265,280],300),[90,90,90,90],1.52,[['BIU-011','OZU-062']]);assert.ok(r.events.some(e=>e.hits.some(h=>/Rear edge is only 15\.0 mm/.test(h))));assert.ok(!r.events.some(e=>e.hits.some(h=>/beyond X travel/.test(h))));}
{const r=run(strip([0,40,120,160],1500),[90,90],1.9,[['BIU-036','OZU-052']]);assert.match(r.reason,/Not enough tool length: this part needs 1495 mm/);}
// 5. A backgauge problem on the next bend is not blamed on the bend before it.
{const r=run(strip([0,50,110,180,230],200),[30,-60,90],1.9,[['BIU-036','OZU-052']]);assert.deepEqual(r.events.map(e=>e.step),[3]);}
console.log('Design battery: trays and box clear, deep box flagged, joggle moves to a taller die, reasons correct.');
// 6. Every message the worker sends is either progress (no "ok") or the one final result, and the page only finishes on "ok".
{const all=[];const keep=self.postMessage;self.postMessage=m=>{all.push(m);keep(m);};run(strip([0,100,150,250],300),[90,90],1.52,[['BIU-011','OZU-062'],['BIU-225','OZU-062',true]]);self.postMessage=keep;assert.equal(all.filter(m=>m.ok!==undefined).length,1);assert.equal(all.at(-1).ok,true);assert.ok(all.some(m=>m.ok===undefined&&m.progress===undefined),'per-bend punch trial messages carry no percentage');
 const {readFileSync}=await import('node:fs');assert.match(readFileSync(new URL('../dist/multi-ui.mjs',import.meta.url),'utf8'),/if\(d\.ok===undefined\)\{\$\('multiStatus'\)/);console.log('Progress messages no longer end the search early.');}
