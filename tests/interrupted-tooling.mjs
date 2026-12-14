import assert from 'node:assert/strict';
import fs from 'node:fs';
import {bendIntervals,buildToolLayout,stationFor,wilaSet} from '../dist/tool-stations.mjs';
import {multiFromDXF} from '../dist/multi-core.mjs';
import {multiStation} from '../dist/multi-motion.mjs';
import {operatorFeed,operatorFeeds,operatorWarning} from '../dist/operator-feed.mjs';
import {studyMulti,collisionScene} from '../dist/multi-study.mjs';
import {checkMeshes,collidersFor} from '../dist/collision-core.mjs';
import {Mesh,BoxGeometry,MeshBasicMaterial,Vector3} from '../dist/vendor/three.module.js';
const bend=intervals=>({v:[1,0],segments:intervals.map(([a,b])=>({a:[a,0],b:[b,0]}))});
assert.deepEqual(bendIntervals(bend([[0,40],[20,50],[50,70],[90,130]])),[[0,70],[90,130]]);
const mock={bends:[bend([[0,60],[90,180]])],contours:[[[0,0],[180,0],[180,60],[0,60]]],setup:{toolMode:'segmented',segmentSets:4,toolLength:3100}};mock.toolLayout=buildToolLayout(mock);
assert.equal(mock.toolLayout.stations.length,2,'Asymmetric gap patterns require separate mirrored stations');
for(const feed of [1,-1]){const st=stationFor(mock,0,feed);assert.equal(st.runs.length,2);assert.equal(st.gaps.length,1);for(const segment of st.segments)assert.ok(st.runs.some(r=>Math.abs(segment.center-(st.center+r.offset))+segment.length/2<=r.width/2+1e-6));}
assert.throws(()=>buildToolLayout({...mock,setup:{toolMode:'continuous'}}),/Interrupted bend/);
assert.throws(()=>buildToolLayout({...mock,bends:[bend([[0,12],[40,100]])]}),/shorter than the 20 mm/);
const line=(a,b,l)=>['0','LINE','8',l,'10',a[0],'20',a[1],'11',b[0],'21',b[1]],pts=[[-100,-40],[15,-40],[15,40],[-100,40]];
const d=['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES',...pts.flatMap((p,i)=>line(p,pts[(i+1)%4],'CUT')),...line([0,-40],[0,40],'BEND'),'0','ENDSEC','0','EOF',''].join('\n');
const m=multiFromDXF(d);m.setup={toolMode:'segmented',segmentSets:2,feedPolicy:'require',die:'OZU-062',punch:'BIU-011',tensile:420};const sign=operatorFeed(m,[90],0).sign;assert.equal(operatorFeeds(m,[90],[0],1.2192)[0],sign);const strict=studyMulti(m,[90],1.2192);assert.equal(strict.feasible,true);assert.equal(strict.feeds[0],sign);assert.ok(strict.events.some(e=>e.hits.some(h=>h.startsWith('Backgauge support error'))));
m.setup.feedPolicy='prefer';const loose=studyMulti(m,[90],1.2192);assert.equal(loose.feeds[0],-sign);assert.ok(operatorWarning(m,[90],0,-sign));assert.ok(loose.events.some(e=>e.hits.some(h=>h.includes('Longer developed side faces machine'))),'Reversed orientation must be a reported event');
if(process.argv[2]){
 const coin=multiFromDXF(fs.readFileSync(process.argv[2],'utf8'));coin.setup={...m.setup,feedPolicy:'require',toolLength:3100};coin.toolLayout=buildToolLayout(coin);const angles=coin.bends.map(()=>-90),order=coin.bends.map((_,i)=>i),t=1.2192;
 const used=coin.toolLayout.stations.flatMap(s=>s.pieces);for(const n of new Set(wilaSet))assert.ok(used.filter(v=>v===n).length<=wilaSet.filter(v=>v===n).length*2);
 for(const feed of [1,-1]){const station=stationFor(coin,0,feed),frame=multiStation(coin,angles,order,0,0,t,feed),h=coin.tree.find(h=>h.bend===0),matrix=frame.placement.clone().multiply(frame.matrices[h.parent]);const intervals=coin.bends[0].segments.map(s=>[s.a,s.b].map(p=>new Vector3(...p,0).applyMatrix4(matrix).z).sort((a,b)=>a-b));for(const seg of station.segments)assert.ok(intervals.some(([a,b])=>seg.center-seg.length/2>=a-1e-5&&seg.center+seg.length/2<=b+1e-5),'Every installed section must lie within a real bend interval in either feed');
 const scene=collisionScene(coin,t),z=(station.gaps[0].start+station.gaps[0].end)/2;for(const y of [-40,frame.nose+30]){const probe=new Mesh(new BoxGeometry(1,1,1),new MeshBasicMaterial());probe.position.set(0,y,z);assert.deepEqual(checkMeshes([probe],collidersFor(scene.config,frame)).filter(h=>['Die','Punch'].includes(h)),[],'Tool collision volumes must leave the central gap open');probe.geometry.dispose();probe.material.dispose();}scene.dispose();}
 const result=studyMulti(coin,angles,t);assert.equal(result.feasible,true);result.order.forEach((id,i)=>assert.equal(operatorWarning(coin,angles,id,result.feeds[i]),''));console.log('Uploaded coin box: gapped tooling fits both orientations, catalog stock is respected, collision volumes omit the gap, all selected feeds obey strict operator-side policy.');
}
console.log('Interrupted sections, mirrored layouts, short-run rejection, strict feeds and explicit reversal warnings verified.');
// Longer side stays toward the operator; a too-short front portion gets the one-hand warning.
{const {operatorWarning:w,operatorFeed:f}=await import('../dist/operator-feed.mjs');const m2=multiFromDXF(d);m2.setup={minHandGrip:10};const s2=f(m2,[90],0);assert.deepEqual(s2.allowed,[s2.sign]);assert.equal(w(m2,[90],0,s2.sign),'');m2.setup={minHandGrip:500};assert.match(w(m2,[90],0,s2.sign),/one hand/);console.log('Longer side to operator kept; one-hand grip checked.');}
