import assert from 'node:assert/strict';
import fs from 'node:fs';
import {multiFromDXF} from '../dist/multi-core.mjs';
import {multiStation,multiMotion} from '../dist/multi-motion.mjs';
import {gaugeTarget,gaugeProblem,movingGauge} from '../dist/multi-gauge.mjs';
import {studyMulti,collisionScene} from '../dist/multi-study.mjs';
const line=(a,b,l)=>['0','LINE','8',l,'10',a[0],'20',a[1],'11',b[0],'21',b[1]],pts=[[-60,-30],[160,-30],[160,0],[25,0],[25,30],[-60,30]];
const d=['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES',...pts.flatMap((p,i)=>line(p,pts[(i+1)%pts.length],'CUT')),...line([0,-30],[0,30],'BEND'),'0','ENDSEC','0','EOF',''].join('\n');
const m=multiFromDXF(d),t=1.2192;
const targets=[1,-1].map(feed=>gaugeTarget(m,multiStation(m,[90],[0],0,0,t,feed),t));
// The E-Brake Z2 finger only has a 100 mm dX stroke (±50 mm): a 135 mm stagger cannot be gauged on both edges.
for(const g of targets)if(!gaugeProblem(g)){assert.ok(Math.abs(g[0].x-g[1].x)<=50+1e-6,'dX stagger must stay within ±50 mm');assert.equal(g[0].y,g[1].y);}
assert.ok(targets.every(g=>gaugeProblem(g)||Math.abs(g[0].x-g[1].x)<=50));
{const {gaugeLimits}=await import('../dist/multi-gauge.mjs');assert.equal(gaugeLimits.maxX,550);assert.equal(gaugeLimits.layOnX,575);assert.equal(gaugeLimits.maxR-gaugeLimits.minR,150);assert.equal(gaugeLimits.maxDX,50);}
if(process.argv[2]){
 const aux=multiFromDXF(fs.readFileSync(process.argv[2],'utf8'));aux.setup={toolMode:'segmented',segmentSets:2,toolLength:3100,material:'galv18',tensile:420,die:'OZU-062',punch:'BIU-011',preferLongOperator:true};
 const angles=[-90,-90,-90],s=studyMulti(aux,angles,t);assert.equal(s.feasible,true);
 const scene=collisionScene(aux,t);
 for(let i=0;i<2;i++){for(const p of [0,.03,.07]){const f=multiMotion(aux,angles,s.order,i+p,t,s.feeds,s.shifts);assert.equal(gaugeProblem(f.gauge),'');assert.ok(f.gauge.every(g=>g.flatSupport));assert.equal(f.gauge[0].y,f.gauge[1].y);assert.deepEqual(scene.check(f).filter(h=>h.startsWith('Backgauge')),[]);}}
 const second=multiMotion(aux,angles,s.order,1,t,s.feeds,s.shifts).gauge;assert.ok(Math.abs(second[0].x-second[1].x)>1);
 assert.ok(!s.events.some(e=>e.step<=2&&e.hits.some(h=>h.startsWith('Backgauge'))));scene.dispose();
 console.log('AUX first two loading poses have flat support, common height and no finger/ledge penetration; second bend uses independent depths.');
}
console.log('Manual travel limits enforced: X 550/575 mm, R 150 mm, dX ±50 mm; common height retained.');
