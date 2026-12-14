import assert from 'node:assert/strict';
const {fingerBoxes,hitsDie,fingerProfile}=await import('../dist/multi-gauge.mjs');
const tools={dieWidth:60,dieH:60};
assert.ok(hitsDie(fingerBoxes({x:20,y:-10,z:0}),tools),'finger below the die shoulder inside the die width hits the die');
assert.ok(!hitsDie(fingerBoxes({x:60,y:0,z:0}),tools),'finger behind the die at shoulder height is clear');
assert.ok(hitsDie(fingerBoxes({x:40,y:-70,z:0}),tools),'finger down at the holder hits it');
assert.equal(fingerProfile.tip[0]+fingerProfile.step[0],35);
// An unsupported step is reported as an ERROR in the study warnings.
const {multiFromDXF}=await import('../dist/multi-core.mjs');const {studyMulti}=await import('../dist/multi-study.mjs');
const line=(a,b,l)=>['0','LINE','8',l,'10',a[0],'20',a[1],'11',b[0],'21',b[1]],pts=[[-60,-3],[50,-3],[50,3],[-60,3]];
const m=multiFromDXF(['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES',...pts.flatMap((p,i)=>line(p,pts[(i+1)%4],'CUT')),...line([0,-3],[0,3],'BEND'),'0','ENDSEC','0','EOF',''].join('\n'));
m.setup={material:'galv18',die:'OZU-062',punch:'BIU-011',tensile:420,toolMode:'segmented',segmentSets:2,runAnyway:true};
const s=studyMulti(m,[90],1.2192);assert.ok(s.warnings.some(w=>/^ERROR — backgauge cannot/.test(w)),s.warnings.join(' | '));
console.log('Backgauge never placed in the die; unsupported steps raise an ERROR.');
