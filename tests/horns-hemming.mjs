import assert from 'node:assert/strict';
import {toolProfiles} from '../dist/sequence-core.mjs';
import {toolPieces} from '../dist/tool-horns.mjs';
import {pressSetup} from '../dist/press-setup.mjs';
import {punches,dies,tool} from '../dist/tool-library.mjs';
import {rankTools} from '../dist/tool-select.mjs';
// Hemming / flattening tools exist and are never auto-selected.
for(const c of ['BIU-051','BIU-053','BIU-041','OZU-083','OZU-381','OZU-384','DDU-001','DDU-002','DDU-004'])assert.ok(tool(c),c);
const r=rankTools({thickness:1.5,material:'ss',tensile:700,maxAngle:90,shortestFlange:30,longestBend:300},{capacityKN:980,stack:190,q:606});
assert.ok(r.candidates.every(c=>!tool(c.punch).special&&!tool(c.die).special));
// Flat and U die profiles are valid polygons; flat punch has a flat face at the nose.
const flat=pressSetup({punch:'BIU-041',die:'OZU-384'}).tools,fp=toolProfiles(0,flat);assert.equal(fp.die.length,4);assert.equal(Math.min(...fp.punch.map(p=>p[1])),0);
const u=toolProfiles(0,pressSetup({punch:'BIU-051',die:'OZU-083'}).tools);assert.equal(Math.min(...u.die.map(p=>p[1])),-79);assert.ok(u.die.some(p=>Math.abs(p[1]+59)<1e-9));
assert.ok(Number.isFinite(pressSetup({punch:'BIU-041',die:'OZU-384'}).tools.v));
// Gooseneck family scales to H163.
const g=toolProfiles(0,pressSetup({punch:'BIU-225'}).tools);assert.ok(Math.abs(Math.max(...g.punch.map(p=>p[1]))-163)<1e-6);
// Horns: tip runs the full segment, body is set back at both station ends.
const t={...pressSetup({horns:true,hornReach:30,hornHeight:30}).tools,stations:[{segments:[{length:100,center:-50},{length:100,center:50}]}]};
const pieces=toolPieces(t,toolProfiles(0,t)).filter(p=>p.name==='Punch'),tips=pieces.filter(p=>!p.horned),bodies=pieces.filter(p=>p.horned);
assert.equal(tips.reduce((s,p)=>s+p.length,0),200);assert.equal(bodies.reduce((s,p)=>s+p.length,0),140);
assert.ok(Math.max(...tips.flatMap(p=>p.poly.map(q=>q[1])))<=30+1e-9);
console.log('Horned punch stations, hemming/flattening tools and gooseneck family verified.');
