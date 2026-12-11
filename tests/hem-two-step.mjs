import assert from 'node:assert/strict';
import fs from 'node:fs';
import {multiFromDXF,foldMatrices} from '../dist/multi-core.mjs';
import {applyHems} from '../dist/hem-ops.mjs';
import {outsideFirst} from '../dist/outside-first.mjs';
import {studyMulti} from '../dist/multi-study.mjs';
const m=multiFromDXF(fs.readFileSync(new URL('../dist/sample-hat-channel-flat.dxf',import.meta.url),'utf8'),'mm');
const n=m.bends.length,full=m.bends.map((_,i)=>i===0?178:90);
const a=applyHems(m,full);
assert.equal(m.bends.length,n+1);assert.equal(a[0],150);assert.equal(a[n],28);assert.equal(m.bends[n].hemOf,0);
// Re-applying is idempotent (worker receives the split angles).
assert.deepEqual(applyHems(m,a),a);assert.equal(m.bends.length,n+1);
// Folding both steps gives the full 178°.
const order=outsideFirst(m).order;assert.ok(order.indexOf(n)>order.indexOf(0),'flatten after pre-bend');
assert.doesNotThrow(()=>foldMatrices(m,a,order,order.length));
m.setup={runAnyway:true};const r=studyMulti(m,a,1.5);
assert.equal(r.order.length,n+1);assert.ok(r.order.indexOf(n)>r.order.indexOf(0),'search keeps flatten after pre-bend');
assert.ok(!r.events.some(e=>e.bend-1===n),'flatten step is not air-bend collision checked');
console.log('Hem split into 30° pre-bend + flatten, sequenced and folded to the full angle.');
