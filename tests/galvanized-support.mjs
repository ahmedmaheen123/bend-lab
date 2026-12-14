import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.js';
class Element{constructor(){this.children=[];this.dataset={};this.style={};this.value='';this.checked=false;this.hidden=false;this.clientWidth=900;this.clientHeight=500;this.classList={toggle(){},add(){},remove(){}};}append(...c){this.children.push(...c);}appendChild(c){this.append(c);}replaceChildren(...c){this.children=c;}setAttribute(){}addEventListener(){}removeEventListener(){}getContext(){return null;}querySelectorAll(){return this.children.flatMap(x=>x.children||[]).filter(x=>x.type==='checkbox'&&x.checked);}}
const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};globalThis.document={getElementById:$,createElement:()=>new Element(),createElementNS:()=>new Element(),createTextNode:text=>({textContent:text})};globalThis.window={addEventListener(){}};globalThis.devicePixelRatio=1;let nextFrame;globalThis.requestAnimationFrame=cb=>{nextFrame=cb;};globalThis.ResizeObserver=class{observe(){}};globalThis.sessionStorage={getItem(){return null;}};

const {multiFromDXF}=await import('../dist/multi-core.mjs');
const {studyMulti}=await import('../dist/multi-study.mjs');
const {pressSetup,forceFor}=await import('../dist/press-setup.mjs');
const mk=(xr,w=10)=>{const pts=[[-60,-w],[xr,-w],[xr,w],[-60,w]];return ['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES',...pts.flatMap((p,i)=>line(p,pts[(i+1)%4],'CUT')),...line([0,-w],[0,w],'BEND'),'0','ENDSEC','0','EOF',''].join('\n');};
const line=(a,b,l)=>['0','LINE','8',l,'10',a[0],'20',a[1],'11',b[0],'21',b[1]],pts=[]
const dxf=mk(50,3); // 6 mm wide strip: too narrow for even one finger to locate
const setup={material:'galv18',die:'OZU-062',punch:'BIU-011',tensile:420,toolMode:'segmented',segmentSets:2};
const m=multiFromDXF(dxf);m.setup=setup;
const study=studyMulti(m,[90],1.2192);
assert.equal(pressSetup(setup).tools.v,10);assert.equal(pressSetup(setup).tools.punchH,120);
assert.equal(pressSetup(setup).tools.punchR,1);assert.equal(pressSetup(setup).maxNose,240.925);
assert.ok(Math.abs(forceFor(1000,1.2192,setup).kN-88.6512592896)<.001);
assert.equal(study.feasible,true,'Unsupported narrow sheet must retain complete sequence');
assert.equal(study.order.length,1);assert.equal(study.clear,false);
assert.ok(study.events.some(e=>e.hits.some(h=>h.startsWith('Backgauge support error'))));
$('toolMode').value='segmented';$('multiThickness').value='.125';$('multiUnits').value='auto';$('pauseMulti').checked=false;
let pending=[];
globalThis.Worker=class{constructor(url){this.url=url;}terminate(){}postMessage(data){pending.push(Promise.resolve().then(()=>this.onmessage({data:this.url.includes('multi-step-worker')?{ok:true,mesh:{attributes:{position:{array:[0,0,0,1,0,0,0,1,0]}},index:{array:[0,1,2]}}}:{ok:true,result:data.action==='study'?study:{angles:[90],thickness:1.2192,alignment:new THREE.Matrix4().elements,fitScore:0,ambiguous:false}}})));}};
await import('../dist/multi-ui.mjs');
$('setupMaterial').value='galv18';$('setupMaterial').onchange();
assert.equal($('setupDie').value,'OZU-062');assert.equal($('setupPunch').value,'BIU-011');assert.equal($('multiThickness').value,'0.048');
$('multiDXF').files=[new File([dxf],'narrow.dxf')];await $('multiDXF').onchange();
$('multiSTEP').files=[new File(['mock'],'narrow.stp')];await $('multiSTEP').onchange();while(pending.length)await Promise.all(pending.splice(0));
assert.equal($('gaugeWarning').hidden,false);assert.match($('gaugeWarning').textContent,/Step 1/);
$('multiReviewed').checked=true;$('multiReviewed').onchange();$('searchMulti').onclick();while(pending.length)await Promise.all(pending.splice(0));
assert.equal($('playMulti').disabled,false);
$('playMulti').onclick();nextFrame(100);nextFrame(180);
assert.equal($('playMulti').textContent,'Resume · setup review','Support error pauses even with collision pause disabled');
const paused=Number($('multiTimeline').value);$('playMulti').onclick();nextFrame(260);nextFrame(340);
assert.ok(Number($('multiTimeline').value)>paused,'Resume advances beyond unsupported pose');
assert.equal($('playMulti').textContent,'Ⅱ Pause','No repeated pause at each animation frame');
{const n2=multiFromDXF(mk(50));n2.setup=setup;const s2=studyMulti(n2,[90],1.2192);assert.ok(!s2.events.some(e=>e.hits.some(h=>h.startsWith('Backgauge support error'))),'A 20 mm wide sheet is held by one finger');}
console.log('One-finger support on a narrow sheet verified.');
console.log('Galvanized tooling, full unsupported sequence, prior warning, one-time support pause and Resume verified.');
