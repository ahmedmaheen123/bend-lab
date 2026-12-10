import assert from 'node:assert/strict';
import {Vector3} from '../dist/vendor/three.module.js';
import {multiFromDXF} from '../dist/multi-core.mjs';
import {multiStation} from '../dist/multi-motion.mjs';
import {operatorFeed} from '../dist/operator-feed.mjs';
import {studyMulti} from '../dist/multi-study.mjs';
const line=(a,b,l)=>['0','LINE','8',l,'10',a[0],'20',a[1],'11',b[0],'21',b[1]];
for(const vertical of [false,true]){const swap=p=>vertical?[p[1],p[0]]:p,pts=[[-180,-40],[30,-40],[30,40],[-180,40]].map(swap),d=['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES',...pts.flatMap((p,i)=>line(p,pts[(i+1)%4],'CUT')),...line(swap([0,-40]),swap([0,40]),'BEND'),'0','ENDSEC','0','EOF',''].join('\n'),m=multiFromDXF(d);
for(const angle of [-90,90]){const f=operatorFeed(m,[angle],0);assert.equal(f.frontLength,180);assert.equal(f.rearLength,30);const frame=multiStation(m,[angle],[0],0,0,3.175,f.sign),xs=m.contours[0].map(p=>new Vector3(...p,0).applyMatrix4(frame.placement).x);assert.ok(Math.abs(Math.min(...xs)+180)<1e-6);assert.ok(Math.abs(Math.max(...xs)-30)<1e-6);const r=(m.setup={lowerHolder:60,toolSpace:450},studyMulti(m,[angle],3.175));assert.deepEqual(r.feeds,[f.sign]);assert.match(r.feedPolicy,/Both feed directions checked/);}}
console.log('Long side remains at operator X<0 for both bend signs and perpendicular axes; search prefers that orientation when support is equivalent.');
