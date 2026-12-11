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
// Horns (WILA drawing): tip strip 10 mm full length; R25 notch at each outer end; full body above the notch.
const t={...pressSetup({horns:true,hornReach:25,hornHeight:10}).tools,stations:[{segments:[{length:250,center:0}],punchSegments:[{length:100,center:-75,horn:'left'},{length:50,center:0,horn:null},{length:100,center:75,horn:'right'}]}]};
const prof=toolProfiles(0,t),pieces=toolPieces(t,prof).filter(p=>p.name==='Punch'),span=p=>[p.center-p.length/2,p.center+p.length/2];
const at=y=>pieces.filter(p=>p.horned!==undefined&&Math.min(...p.poly.map(q=>q[1]))<=y&&Math.max(...p.poly.map(q=>q[1]))>=y);
const cover=y=>pieces.filter(p=>Math.min(...p.poly.map(q=>q[1]))<=y&&Math.max(...p.poly.map(q=>q[1]))>=y).reduce((s,p)=>s+p.length,0);assert.equal(cover(5),250);assert.ok(Math.abs(cover(36)-(250-2*25))<10,'notch about 25 mm deep at each end');assert.equal(cover(100),250);
// Facing pair: right-horn then left-horn piece -> one round window at the joint.
const {buildToolLayout}=await import('../dist/tool-stations.mjs');
const g2={...t,stations:[{segments:[{length:250,center:0}],punchSegments:[{length:25,center:-112.5,horn:null},{length:100,center:-50,horn:'right'},{length:100,center:50,horn:'left'},{length:25,center:112.5,horn:null}]}]};
const gp=toolPieces(g2,prof).filter(p=>p.name==='Punch'),hole=y=>{const iv=gp.filter(p=>Math.min(...p.poly.map(q=>q[1]))<=y&&Math.max(...p.poly.map(q=>q[1]))>=y).map(span).sort((a,b)=>a[0]-b[0]);let gap=0;for(let i=1;i<iv.length;i++)gap=Math.max(gap,iv[i][0]-iv[i-1][1]);return gap;};
assert.ok(hole(36)>40&&hole(36)<=50,'round window ~2R wide at its centre');assert.ok(hole(5)<1e-6,'tip strip continuous');assert.ok(hole(100)<1e-6,'body continuous above');
console.log('Horned punch stations, hemming/flattening tools and gooseneck family verified.');
