import assert from 'node:assert/strict';
import {outsideFirst,outerCandidates} from '../dist/outside-first.mjs';
const m={bends:[0,1,2,3],tree:[{parent:0,child:1,bend:0},{parent:1,child:2,bend:1},{parent:0,child:3,bend:2},{parent:3,child:4,bend:3}]};
const p=outsideFirst(m);assert.deepEqual(p.levels,[1,0,1,0]);assert.deepEqual(p.order,[1,3,0,2]);assert.deepEqual(outerCandidates(p.levels,[]),[1,3]);assert.deepEqual(outerCandidates(p.levels,[1]),[3]);assert.deepEqual(outerCandidates(p.levels,[1,3]),[0,2]);
const repeated={bends:[0,1],tree:[{parent:0,child:1,bend:0},{parent:0,child:2,bend:0},{parent:1,child:3,bend:1},{parent:2,child:4,bend:1}]};assert.deepEqual(outsideFirst(repeated).order,[1,0]);
assert.throws(()=>outsideFirst({bends:[0,1],tree:[{parent:0,child:1,bend:0},{parent:1,child:2,bend:1},{parent:2,child:3,bend:0}]}),/ambiguous/);
console.log('Outer flanges precede inner bends across branches; repeated axes supported and conflicting dependencies rejected.');
// The base is the central panel even when a side flange is the largest panel.
const big={bends:[0,1,2],panels:[{area:900},{area:400},{area:300},{area:200}],hinges:[{panels:[0,1],bend:0},{panels:[1,2],bend:1},{panels:[2,3],bend:2}],tree:[{parent:0,child:1,bend:0},{parent:1,child:2,bend:1},{parent:2,child:3,bend:2}]};
const pb=outsideFirst(big);assert.deepEqual(outerCandidates(pb.levels,[]),[0,2]);console.log('Central panel is the base: both outer bends come first.');
