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
// One finger is enough: the second finger may be out of contact but must keep every backgauge rule.
{const {gaugeLimits}=await import('../dist/multi-gauge.mjs');const {multiMotion}=await import('../dist/multi-motion.mjs');
 const line=(a,b,l)=>['0','LINE','8',l,'10',a[0],'20',a[1],'11',b[0],'21',b[1]],w=8,pts=[[-60,-w],[50,-w],[50,w],[-60,w]];
 const m2=multiFromDXF(['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES',...pts.flatMap((p,i)=>line(p,pts[(i+1)%4],'CUT')),...line([0,-w],[0,w],'BEND'),'0','ENDSEC','0','EOF',''].join('\n'));
 m2.setup={material:'galv18',die:'OZU-062',punch:'BIU-011',tensile:420,toolMode:'segmented',segmentSets:2,runAnyway:true};
 const s2=studyMulti(m2,[90],1.2192),f=multiMotion(m2,[90],s2.order,0,1.2192,s2.feeds,s2.shifts),g=f.gauge,L=gaugeLimits;
 assert.ok(g.every(x=>x.valid),'one-finger setup is valid');const on=g.filter(x=>!x.idle);assert.ok(on.length>=1);
 if(g.some(x=>x.idle)){assert.ok(Math.abs(g[0].x-g[1].x)<=L.maxDX+1e-6);assert.ok(Math.abs(g[0].y-g[1].y)<.05);assert.ok(Math.abs(g[0].z-g[1].z)>=L.minSpacing);}
 console.log('One finger set right; second finger within all rules:',g.map(x=>x.state).join(' | '));}
// Short flange on a wide die: the shelf is shortened to stay clear of the die (stop face only if under 4 mm).
{const line=(a,b,l)=>['0','LINE','8',l,'10',a[0],'20',a[1],'11',b[0],'21',b[1]],outline=[[0,30],[30,30],[30,0],[130,0],[130,30],[160,30],[160,180],[130,180],[130,210],[30,210],[30,180],[0,180]],bend=[[[30,30],[30,180]],[[130,30],[130,180]],[[30,30],[130,30]],[[30,180],[130,180]]];
 const tray=multiFromDXF(['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES',...outline.flatMap((p,i)=>line(p,outline[(i+1)%outline.length],'CUT')),...bend.flatMap(s=>line(...s,'BEND')),'0','ENDSEC','0','EOF',''].join('\n'));
 tray.setup={material:'ss',tensile:600,toolMode:'segmented',segmentSets:2,runAnyway:true,punch:'BIU-014',die:'OZU-354'};
 const {multiMotion}=await import('../dist/multi-motion.mjs'),{gaugeProblem}=await import('../dist/multi-gauge.mjs');const r=studyMulti(tray,[90,90,90,90],3.175);
 assert.ok(!r.events.length,'tray on OZU-354 runs clean with the longer side to the operator');
 for(let s=0;s<4;s++){const f=multiMotion(tray,[90,90,90,90],r.order,s+.01,3.175,r.feeds,r.shifts);assert.equal(gaugeProblem(f.gauge),'');assert.ok(f.gauge.every(g=>g.x-g.supportDepth>=22-1e-6),'shelf kept clear of the 44 mm die');}
 console.log('Box demo on OZU-354: backgauge shelf shortened to clear the die on every step.');}
