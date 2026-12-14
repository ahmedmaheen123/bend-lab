// Realistic visual model of the SafanDarley E-Brake Premium 100-3100 and its CNC backgauge.
// Visual only: collision checking still uses machine.js / multi-gauge.mjs envelope boxes.
// Machine coordinates (mm): +X toward the rear (behind the die), Y up, Z along the bed.
// Y = 0 is the die shoulder. Published data used: working length 3100; open space between the WILA holders 16.375 in (measured), stroke 300,
// overall 4080 x 1775 x 2510, backgauge X 550 / R 150, lower beam height ~1030 (spec sheet
// option 3.0.8142 lowers it to 830 for +200 Q), O-frame, belt/pulley servo drive, EC20 control
// on swivel arm, fixed vertical safety light guard, two 750 mm front support arms.
// Covers, castings and the finger profile are reconstructions, not manufacturer CAD.
import * as THREE from './vendor/three.module.js';

const std=(color,roughness,metalness,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
export const machineMaterials={
 graphite:std(0x30373d,.55,.3),
 dark:std(0x1d2226,.6,.3),
 lime:std(0x86a83a,.5,.08),
 steel:std(0xc3c9ce,.26,.92),
 alu:std(0xd3d7da,.36,.78),
 black:std(0x111315,.72,.15),
 wila:std(0x2b3036,.42,.55),
 belt:std(0x0c0d0e,.85,0),
 yellow:std(0xf0c419,.45,.1),
 red:std(0xc62828,.45,.1),
 floor:std(0xd7dadc,.93,0),
 hit:std(0xe53935,.45,.1,{emissive:0x5a0000}),
 guard:new THREE.MeshBasicMaterial({color:0xff2a2a,transparent:true,opacity:.022,depthWrite:false,side:THREE.DoubleSide}),
 line:new THREE.LineBasicMaterial({color:0x0b0e10,transparent:true,opacity:.38})
};
const M=machineMaterials;

// ---------- geometry helpers ----------
function rrShape(x0,y0,x1,y1,r){const s=new THREE.Shape();r=Math.max(.5,Math.min(r,(x1-x0)/2-.1,(y1-y0)/2-.1));s.moveTo(x0+r,y0);s.lineTo(x1-r,y0);s.quadraticCurveTo(x1,y0,x1,y0+r);s.lineTo(x1,y1-r);s.quadraticCurveTo(x1,y1,x1-r,y1);s.lineTo(x0+r,y1);s.quadraticCurveTo(x0,y1,x0,y1-r);s.lineTo(x0,y0+r);s.quadraticCurveTo(x0,y0,x0+r,y0);return s;}
function polyShape(pts){const s=new THREE.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s;}
function gExtrude(shape,z0,z1,bevel=0){const depth=Math.max(.5,z1-z0-2*bevel),g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:6});g.translate(0,0,z0+bevel);return g;}
function gBox(x0,x1,y0,y1,z0,z1){const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0);g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);return g;}
function gRBox(x0,x1,y0,y1,z0,z1,r=8){const b=Math.max(0,Math.min(r*.6,(z1-z0)/4,(x1-x0)/4,(y1-y0)/4));return gExtrude(rrShape(x0+b,y0+b,x1-b,y1-b,r),z0,z1,b);}
function gCyl(r,len,axis,c,seg=28){const g=new THREE.CylinderGeometry(r,r,len,seg);if(axis==='x')g.rotateZ(Math.PI/2);if(axis==='z')g.rotateX(Math.PI/2);g.translate(...c);return g;}

function canvasTexture(w,h,paint){try{if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext?.('2d');if(!ctx)return null;paint(ctx,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}catch{return null;}}

// ---------- shared environment (soft studio reflections) ----------
let envCache=null;
export function machineEnvironment(renderer){
 if(envCache||!renderer)return envCache;
 try{const room=new THREE.Scene(),box=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0x9aa3aa,side:THREE.BackSide}));box.scale.set(20,9,20);box.position.y=3.5;room.add(box);
 const lamp=(w,h,x,y,z,ry,c=0xffffff,i=6)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.set(Math.PI/2,ry,0);room.add(m);};
 lamp(12,2,0,7.9,-3,0);lamp(12,2,0,7.9,3,0);lamp(3,3,-6,7.9,0,0,0xdfe9ff,4);
 const wall=new THREE.Mesh(new THREE.PlaneGeometry(8,4),new THREE.MeshBasicMaterial({color:0xffffff}));wall.position.set(-9.9,3,0);wall.rotation.y=Math.PI/2;room.add(wall);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshBasicMaterial({color:0x5b6166}));floor.rotation.x=-Math.PI/2;floor.position.y=-1;room.add(floor);
 const pm=new THREE.PMREMGenerator(renderer);envCache=pm.fromScene(room,.03).texture;pm.dispose();}catch{envCache=null;}
 return envCache;
}

// ---------- model ----------
export function createMachineModel(t={},m={},gaugeCount=2){
 const ph=t.punchH??100,dh=t.dieH??60,uh=m.upperHolder??80,lh=m.lowerHolder??110;
 const bedTop=-dh-lh,floorY=bedTop-1030,topY=floorY+2510;
 const HL=1550,FI=1570,FO=1620,TO=2040;   // half working length, frame plate inner/outer, tower outer (4080 overall)
 const thrLo=bedTop+40,thrHi=bedTop+640;   // O-frame throat (front opening between beams)
 const root=new THREE.Group();root.name='SafanDarley E-Brake 100-3100 (visual model)';
 const keyed=new Map(),owned=[];
 function add(parent,geo,mat,{edges=true,key=null,shadow=true}={}){const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=shadow;mesh.receiveShadow=true;if(edges){const l=new THREE.LineSegments(new THREE.EdgesGeometry(geo,28),M.line);l.raycast=()=>{};mesh.add(l);}
  mesh.userData.base=mat;if(key)mesh.userData.key=key;parent.add(mesh);return mesh;}
 // Merge every static part of a group into one mesh per material/collision key, plus one outline mesh: far fewer draw calls.
 function mergeGroup(g){const buckets=new Map(),lines=[],old=new Set();for(const m of [...g.children]){if(!m.isMesh||m.isInstancedMesh||m.userData.dynamic||m.material.map)continue;m.updateMatrix();const base=m.userData.base||m.material,k=(m.userData.key||'')+'|'+base.uuid+'|'+m.castShadow;const geo=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix);if(!buckets.has(k))buckets.set(k,{mat:base,key:m.userData.key,cast:m.castShadow,geos:[]});buckets.get(k).geos.push(geo);for(const c of m.children)if(c.isLineSegments){lines.push(c.geometry.clone().applyMatrix4(m.matrix));old.add(c.geometry);}old.add(m.geometry);g.remove(m);}
  const concat=(geos,names)=>{const out=new THREE.BufferGeometry();for(const n of names){const total=geos.reduce((a,x)=>a+x.attributes[n].array.length,0),arr=new Float32Array(total);let o=0;for(const x of geos){arr.set(x.attributes[n].array,o);o+=x.attributes[n].array.length;}out.setAttribute(n,new THREE.BufferAttribute(arr,3));}geos.forEach(x=>x.dispose());out.computeBoundingSphere();return out;};
  for(const b of buckets.values()){const mesh=new THREE.Mesh(concat(b.geos,['position','normal']),b.mat);mesh.castShadow=b.cast;mesh.receiveShadow=true;mesh.userData.base=b.mat;if(b.key)mesh.userData.key=b.key;g.add(mesh);}
  if(lines.length){const l=new THREE.LineSegments(concat(lines,['position']),M.line);l.raycast=()=>{};g.add(l);}old.forEach(x=>x.dispose());}
 const fixed=new THREE.Group();root.add(fixed);

 // Shop floor, painted safety line and grid
 const floor=new THREE.Group();floor.position.y=floorY;root.add(floor);
 const slab=new THREE.Mesh(new THREE.PlaneGeometry(16000,16000),M.floor);slab.rotation.x=-Math.PI/2;slab.receiveShadow=true;floor.add(slab);
 const grid=new THREE.GridHelper(16000,32,0x9aa2a8,0xb9c0c5);grid.position.y=.6;grid.material.transparent=true;grid.material.opacity=.45;floor.add(grid);
 for(const [x0,x1,z0,z1] of [[-1700,-1650,-2400,2400],[1750,1800,-2400,2400],[-1700,1800,-2450,-2400],[-1700,1800,2400,2450]])add(floor,gBox(x0,x1,0,1.5,z0,z1),M.yellow,{edges:false,shadow:false});

 // O-frame side plates and side towers
 for(const s of [-1,1]){
  const side=s<0?'Left frame column':'Right frame column',zp=s<0?[-FO,-FI]:[FI,FO],zt=s<0?[-TO,-FO]:[FO,TO];
  const plate=polyShape([[-150,floorY+40],[-150,thrLo-20],[360,thrLo],[420,thrLo+60],[420,thrHi-60],[360,thrHi],[-150,thrHi+40],[-150,topY-40],[960,topY-40],[960,floorY+40]]);
  add(fixed,gExtrude(plate,zp[0],zp[1],3),M.graphite,{key:side});
  const tower=new THREE.Shape();tower.moveTo(-270,floorY+70);tower.lineTo(-270,thrLo-30);tower.lineTo(390,thrLo-10);tower.quadraticCurveTo(470,thrLo-10,470,thrLo+70);tower.lineTo(470,thrHi-70);tower.quadraticCurveTo(470,thrHi+10,390,thrHi+10);tower.lineTo(-270,thrHi+60);tower.lineTo(-270,topY-60);tower.quadraticCurveTo(-270,topY-30,-240,topY-30);tower.lineTo(1020,topY-30);tower.quadraticCurveTo(1050,topY-30,1050,topY-60);tower.lineTo(1050,floorY+70);tower.closePath();
  add(fixed,gExtrude(tower,zt[0],zt[1],10),M.graphite,{key:side});
  const zf=s<0?[-TO-7,-TO+1]:[TO-1,TO+7];                       // outer face skins
  add(fixed,gExtrude(polyShape([[-255,thrHi+75],[-255,topY-45],[760,topY-45],[430,thrHi+75]]),zf[0],zf[1],1.5),M.lime,{shadow:false});
  add(fixed,gExtrude(polyShape([[-255,floorY+320],[-255,thrLo-45],[330,thrLo-28],[140,floorY+320]]),zf[0],zf[1],1.5),M.lime,{shadow:false});
  add(fixed,gBox(-291,-281,thrHi+75,topY-50,Math.min(...zt)+18,Math.max(...zt)-18),M.lime);
  add(fixed,gBox(-291,-281,floorY+320,thrLo-45,Math.min(...zt)+18,Math.max(...zt)-18),M.lime);
  const vent=gBox(-2,2,0,10,-55,55);if(s<0)for(let c=0;c<3;c++)for(let r=0;r<9;r++){const v=add(fixed,vent,M.black,{edges:false,shadow:false});v.position.set(780+c*80,floorY+260+r*32,0);v.rotation.y=Math.PI/2;v.position.z=s*(TO+8);}
  for(const x of [-170,950]){add(fixed,gCyl(55,60,'y',[x,floorY+30,s*(FO+TO)/2]),M.steel,{edges:false});add(fixed,gCyl(80,12,'y',[x,floorY+6,s*(FO+TO)/2]),M.dark,{edges:false});}
  if(s>0){ // electrical cabinet door and main isolator on the right tower
   add(fixed,gRBox(520,980,floorY+260,floorY+1480,TO+1,TO+9,10),M.graphite);
   add(fixed,gBox(930,945,floorY+760,floorY+900,TO+9,TO+24),M.black);
   add(fixed,gCyl(70,10,'z',[640,floorY+1330,TO+14]),M.yellow,{edges:false});
   add(fixed,gBox(600,680,floorY+1310,floorY+1350,TO+19,TO+42),M.red);
  }
 }

 // Lower beam (fixed), front cover, support-arm rail
 add(fixed,gBox(-45,45,floorY+90,bedTop-30,-FI,FI),M.graphite,{key:'Fixed lower bed'});
 add(fixed,gBox(-60,60,bedTop-30,bedTop,-HL-8,HL+8),M.alu,{key:'Fixed lower bed'});
 add(fixed,gExtrude(polyShape([[-45,bedTop-42],[-72,bedTop-42],[-150,bedTop-210],[-150,floorY+190],[-45,floorY+190]]),-FI+4,FI-4,3),M.graphite,{key:'Fixed lower bed'});
 add(fixed,gBox(-110,-45,floorY+90,floorY+190,-FI+4,FI-4),M.dark);
 add(fixed,gBox(-163,-155,bedTop-420,bedTop-250,-FI+10,FI-10),M.lime,{shadow:false});
 add(fixed,gBox(-182,-150,bedTop-232,bedTop-196,-FI+10,FI-10),M.steel);
 add(fixed,gBox(200,265,floorY+90,bedTop-140,-FI,FI),M.dark);   // rear stiffener

 // WILA OB-II-HC/UPB hydraulic lower holder (working height 110 mm, width 87 mm), centred on the tool axis.
 // Body, die slot, front clamping-pin strip, UPB fixing bolts and the hydraulic supply at the left end.
 const LK='WILA OB-II-HC hydraulic lower holder',lt=bedTop+lh;
 add(fixed,gBox(-9,43.5,bedTop,lt-14,-HL,HL),M.steel,{key:LK});
 add(fixed,gExtrude(polyShape([[-43.5,bedTop],[-9,bedTop],[-9,lt],[-22,lt],[-43.5,lt-21.5]]),-HL,HL,1),M.steel,{key:LK});   // front bevel with the clamping-pin holes (as photographed)
add(fixed,gBox(9,43.5,lt-14,lt,-HL,HL),M.steel,{key:LK});   // die slot 18 mm
 add(fixed,gBox(-9,9,lt-16,lt-14,-HL,HL),M.dark,{edges:false});
 const holeN=Math.floor((HL*2-40)/38),pin=new THREE.InstancedMesh(gCyl(5.5,4,'x',[0,0,0],12),M.black,holeN),pm=new THREE.Matrix4().makeRotationZ(-Math.PI/4),pt=new THREE.Matrix4();for(let i=0;i<holeN;i++){pt.makeTranslation(-32.6,lt-10.9,-HL+20+i*38).multiply(pm);pin.setMatrixAt(i,pt);}fixed.add(pin);
 const bolt=new THREE.InstancedMesh(gCyl(8,7,'x',[0,0,0],6),M.dark,31),mat4=new THREE.Matrix4();for(let i=0;i<31;i++){mat4.makeTranslation(-47,bedTop+lh*.42,-1500+i*100);bolt.setMatrixAt(i,mat4);}fixed.add(bolt);
 add(fixed,gBox(-30,30,bedTop+20,bedTop+70,-HL-60,-HL),M.dark);                          // oil supply block, left end
 add(fixed,gCyl(5,HL*2-40,'z',[38,bedTop+lh*.55,0],10),M.black,{edges:false});           // rear hydraulic line
 add(fixed,gCyl(9,40,'z',[0,bedTop+45,-HL-80],12),M.yellow,{edges:false});

 // Upper crossbeam, top lid, front fascia
 const beamBottom=topY-230;
 add(fixed,gBox(-70,540,beamBottom,topY-30,-FI,FI),M.graphite,{key:'Upper crossbeam'});
 add(fixed,gRBox(-95,1060,topY-30,topY,-TO,TO,12),M.graphite);
 add(fixed,gRBox(-88,-71,beamBottom+25,topY-45,-FI+12,FI-12,6),M.lime,{shadow:false});
 add(fixed,gBox(-70,-40,beamBottom-12,beamBottom,-FI,FI),M.dark);

 // Servo drives at the rear of the top beam (belt/pulley drive)
 for(const z of [-760,760]){
  add(fixed,gRBox(540,640,topY-220,topY-40,z-170,z+170,8),M.graphite);
  add(fixed,gCyl(118,360,'x',[820,topY-135,z],36),M.dark);
  const fin=gCyl(124,10,'x',[0,0,0],36);for(let i=0;i<9;i++){const f=add(fixed,fin,M.dark,{edges:false});f.position.set(680+i*36,topY-135,z);}
  add(fixed,gCyl(95,40,'x',[1020,topY-135,z],36),M.black,{edges:false});
  add(fixed,gRBox(700,800,topY-40,topY+45,z+40,z+150,6),M.black);
 }

 // Moving ram group: origin at the punch top (nose + punch height)
 const ram=new THREE.Group();root.add(ram);
 // WILA NSCL-II-HC/UPB hydraulic top clamp (working height 80 mm, width 88 mm), centred on the punch axis.
 // Segmented 200 mm bodies, front hydraulic clamping jaw, Safety-Click release buttons, rear oil line.
 // WILA New Standard hydraulic top clamp, as photographed on the machine: black anodised body with a bevelled
 // front, a horizontal groove, and the cover strip with WILA inch/cm scale along the bottom of the front face.
 const cw=(m.clampWidth??88)/2,UK='WILA NSCL-II-HC hydraulic clamp';
 const clampShape=polyShape([[-cw+6,0],[cw,0],[cw,uh],[-cw+14,uh],[-cw,uh-14],[-cw,uh*.56],[-cw+4,uh*.5],[-cw,uh*.44],[-cw,8]]);
 add(ram,gExtrude(clampShape,-HL,HL,2),M.wila,{key:UK});
 for(const z of [-HL-14,HL])add(ram,gBox(-cw-1,cw,0,uh,z,z+14),M.dark,{key:UK});   // end caps
 add(ram,gBox(-9,9,-1,0,-HL,HL),M.dark,{edges:false,shadow:false});                // tang slot at the clamp face
 add(ram,gCyl(5,HL*2-40,'z',[cw-6,uh*.6,0],10),M.black,{edges:false});            // hydraulic clamping line (rear)
 add(ram,gBox(-20,20,uh*.2,uh*.8,-HL-60,-HL-14),M.dark);add(ram,gCyl(9,40,'z',[0,uh*.5,-HL-80],12),M.yellow,{edges:false});
 const scaleTex=(label)=>canvasTexture(2048,128,(c,w,h)=>{c.fillStyle='#0d0f11';c.fillRect(0,0,w,h);c.strokeStyle='#e8ecef';c.fillStyle='#e8ecef';c.lineWidth=2;
  c.font='bold 30px Arial, Helvetica, sans-serif';c.fillText('WILA',18,52);c.font='bold 18px Arial, Helvetica, sans-serif';c.fillText(label,18,88);
  for(let i=0;i<=120;i++){const x=300+i*14.5;c.beginPath();c.moveTo(x,0);c.lineTo(x,i%10===0?34:i%5===0?24:14);c.stroke();c.beginPath();c.moveTo(x,h);c.lineTo(x,h-(i%10===0?30:i%2===0?18:10));c.stroke();if(i%10===0){c.font='18px Arial';c.fillText(String(i/10+3),x+3,54);c.fillText(String(i/5+6),x+3,h-34);}}});
 for(const [grp,y0,y1,x,label] of [[ram,4,uh*.3,-cw-.6,'NEW STANDARD TOOLHOLDER'],[fixed,bedTop+lh-56,bedTop+lh-34,-44.1,'NEW STANDARD BOTTOM TOOL HOLDER']]){
  const tex=scaleTex(label);if(!tex)continue;tex.wrapS=THREE.RepeatWrapping;tex.repeat.set(6,1);owned.push(tex);
  const p=new THREE.Mesh(new THREE.PlaneGeometry(HL*2,y1-y0),new THREE.MeshStandardMaterial({map:tex,roughness:.5,metalness:.2}));p.rotation.y=-Math.PI/2;p.position.set(x,(y0+y1)/2,0);grp.add(p);}
 add(ram,gBox(-45,45,uh,uh+520,-HL,HL),M.graphite,{key:'Moving ram'});
 add(ram,gExtrude(polyShape([[-45,uh+12],[-82,uh+38],[-112,uh+120],[-112,uh+505],[-45,uh+520]]),-HL+6,HL-6,4),M.graphite,{key:'Moving ram'});
 add(ram,gBox(-125,-117,uh+370,uh+470,-HL+20,HL-20),M.lime,{key:'Moving ram',shadow:false});
 for(const z of [-HL-10,HL+10])add(ram,gBox(-32,32,uh+90,uh+470,z-10,z+10),M.steel,{edges:false});
 const anchors=[-1250,-420,420,1250];for(const z of anchors)add(ram,gBox(-38,38,uh+520,uh+575,z-70,z+70),M.steel);
 const label=canvasTexture(1024,128,(c,w,h)=>{c.fillStyle='#86a83a';c.fillRect(0,0,w,h);c.fillStyle='#1d2226';c.font='bold 74px Arial, Helvetica, sans-serif';c.textBaseline='middle';c.fillText('E-BRAKE  100-3100',36,h/2+4);});
 if(label){const p=new THREE.Mesh(new THREE.PlaneGeometry(720,90),new THREE.MeshStandardMaterial({map:label,roughness:.45}));p.rotation.y=-Math.PI/2;p.position.set(-125.6,uh+420,-HL+500);ram.add(p);owned.push(label);}

 // Drive belts between ram anchors and the top beam (two 3 mm belts per anchor)
 const beltGeo=gBox(-2,2,0,1,-30,30),belts=[];
 for(const z of anchors)for(const dz of [-36,36]){const b=add(fixed,beltGeo,M.belt,{edges:false});b.userData.dynamic=true;b.position.set(0,0,z+dz);belts.push(b);}

 // Fixed vertical safety light guard (transmitter / receiver posts and a faint beam plane)
 for(const s of [-1,1]){add(fixed,gRBox(-205,-170,bedTop+30,bedTop+720,s*1596-16,s*1596+16,5),M.dark);add(fixed,gBox(-208,-167,bedTop+690,bedTop+730,s*1596-18,s*1596+18),M.yellow,{edges:false});add(fixed,gBox(-170,-150,bedTop+120,bedTop+160,s*1596-14,s*1596+14),M.graphite,{edges:false});}
 
 // Front sheet support arms (2 x 750 mm, aluminium, brushes) on the lower-beam rail
 for(const z of [-780,780]){
  add(fixed,gRBox(-930,-182,-46,-8,z-35,z+35,5),M.alu);
  add(fixed,gBox(-905,-210,-8,-2,z-26,z+26),M.black,{edges:false});
  add(fixed,gBox(-215,-182,bedTop-225,-10,z-28,z+28),M.graphite);
  add(fixed,gRBox(-205,-150,bedTop-240,bedTop-185,z-70,z+70,6),M.dark);
 }

 // Control: EC20 touchscreen on a height-adjustable swivel arm, right side
 const ya=bedTop+1000;
 add(fixed,gRBox(-640,-262,ya,ya+60,1800,1860,10),M.alu);
 add(fixed,gCyl(42,80,'y',[-640,ya+30,1830]),M.steel,{edges:false});
 add(fixed,gRBox(-670,-610,ya,ya+60,1600,1830,10),M.alu);
 add(fixed,gCyl(24,ya-(bedTop+640),'y',[-640,(ya+bedTop+640)/2,1620]),M.steel,{edges:false});
 add(fixed,gRBox(-700,-635,bedTop+330,bedTop+650,1410,1830,14),M.graphite);
 const screen=canvasTexture(768,544,(c,w,h)=>{c.fillStyle='#0f1b24';c.fillRect(0,0,w,h);c.fillStyle='#22394a';c.fillRect(0,0,w,46);c.fillStyle='#9fc43a';c.fillRect(0,44,w,3);c.fillStyle='#e6edf2';c.font='26px Arial';c.fillText('EC20   Bend 2 / 4',18,31);c.strokeStyle='#5fb6e6';c.lineWidth=7;c.beginPath();c.moveTo(150,150);c.lineTo(150,330);c.lineTo(450,330);c.lineTo(450,150);c.stroke();c.fillStyle='#9fc43a';c.beginPath();c.moveTo(300,365);c.lineTo(270,420);c.lineTo(330,420);c.fill();c.fillStyle='#cfd8de';c.font='24px Arial';['Y1  0.00','Y2  0.00','X  125.0','R    0.0'].forEach((s,i)=>c.fillText(s,560,120+i*58));for(let i=0;i<5;i++){c.fillStyle=i===1?'#9fc43a':'#2b4456';c.fillRect(18+i*150,h-68,135,50);}});
 if(screen){const p=new THREE.Mesh(new THREE.PlaneGeometry(370,260),new THREE.MeshStandardMaterial({map:screen,emissive:0xffffff,emissiveMap:screen,emissiveIntensity:.75,roughness:.2}));p.rotation.y=-Math.PI/2;p.position.set(-701,bedTop+500,1620);fixed.add(p);owned.push(screen);}
 add(fixed,gRBox(-790,-640,bedTop+285,bedTop+310,1440,1800,8),M.graphite);
 add(fixed,gBox(-780,-660,bedTop+310,bedTop+316,1460,1780),M.black,{edges:false});

 // Foot pedal console (hold-to-run) with emergency stop and cable
 add(fixed,gRBox(-980,-720,floorY,floorY+150,-380,-40,24),M.graphite);
 add(fixed,gRBox(-985,-860,floorY+20,floorY+120,-360,-60,10),M.lime);
 add(fixed,gCyl(32,30,'y',[-760,floorY+165,-210]),M.red,{edges:false});
 add(fixed,gCyl(22,20,'y',[-760,floorY+150,-210]),M.yellow,{edges:false});
 const cable=new THREE.CatmullRomCurve3([new THREE.Vector3(-720,floorY+60,-210),new THREE.Vector3(-560,floorY+10,-500),new THREE.Vector3(-380,floorY+10,-1300),new THREE.Vector3(-270,floorY+40,-1750)]);
 add(fixed,new THREE.TubeGeometry(cable,40,9,8),M.black,{edges:false});

 // Backgauge (X / R / Z1 / Z2): fixed X guides, moving carriages, R columns, crossbar, finger units
 const gxZ=1450,gy0=bedTop-330;
 for(const s of [-1,1]){const z=s*gxZ;
  add(fixed,gRBox(60,830,gy0,gy0+80,z-55,z+55,8),M.alu);
  add(fixed,gBox(80,810,gy0+80,gy0+86,z-22,z+22),M.belt,{edges:false});
  add(fixed,gBox(40,70,gy0-20,bedTop-60,z-60,z+60),M.graphite);
  add(fixed,gRBox(830,880,gy0-5,gy0+85,z-60,z+60,6),M.graphite);
  add(fixed,gCyl(42,120,'x',[940,gy0+40,z]),M.black);
 }
 const gauge=new THREE.Group();root.add(gauge);
 const carriages=[],columns=[];
 for(const s of [-1,1]){const c=add(gauge,gRBox(-85,85,0,62,-68,68,8),M.graphite);carriages.push(c);c.userData.z=s*gxZ;const col=add(gauge,gBox(-36,36,0,1,-36,36),M.alu,{edges:false});columns.push(col);col.userData.z=s*gxZ;}
 const bar=new THREE.Group();gauge.add(bar);
 add(bar,gRBox(-55,55,-125,0,-gxZ-40,gxZ+40,8),M.alu);
 for(const [x0,x1] of [[-58,-55],[55,58]])for(const y of [-95,-45])add(bar,gBox(x0,x1,y-6,y+6,-gxZ-30,gxZ+30),M.dark,{edges:false});
 add(bar,gBox(-48,-18,0,14,-gxZ,gxZ),M.steel);
 add(bar,gBox(10,40,0,6,-gxZ,gxZ),M.belt,{edges:false});
 const fingers=[];
 for(let i=0;i<gaugeCount;i++){
  const f=new THREE.Group();gauge.add(f);
  const car=add(f,gRBox(-62,62,0,52,-66,66,8),M.graphite),cap=add(f,gRBox(-50,50,52,62,-56,56,4),M.lime);
  // Finger (side view as on the machine): flat underside, stepped stop tip (front step = stop face), thick slotted arm.
  const riser=add(f,gBox(-58,-22,0,1,-14,14),M.dark),body=add(f,gBox(0,1,-6,20,-10,10),M.alu);
  const nose=add(f,gBox(0,15,-6,8,-6,6),M.steel,{key:`Backgauge ${i+1}`}),tipBase=add(f,gBox(15,35,-6,14,-6,6),M.steel,{key:`Backgauge ${i+1}`}),ledge=add(f,gBox(-1,0,-6,0,-6,6),M.steel,{key:`Backgauge support ledge ${i+1}`});
  const slots=[];for(let k=0;k<10;k++)slots.push(add(f,gRBox(-9,9,20,20.8,-4,4,2),M.black,{edges:false}));
  const block=add(f,gRBox(-14,14,-26,-6,-10,10,2),M.dark),knob=add(f,gCyl(4,8,'y',[0,24,0]),M.black);
  fingers.push({group:f,car,cap,riser,body,nose,ledge,tipBase,slots,block,knob});
 }

 mergeGroup(fixed);mergeGroup(ram);mergeGroup(bar);mergeGroup(floor);
 root.traverse(o=>{if(o.isMesh&&o.userData.key){if(!keyed.has(o.userData.key))keyed.set(o.userData.key,[]);keyed.get(o.userData.key).push(o);}});
 // Shadow-casting key light that frames the whole machine
 const sun=new THREE.DirectionalLight(0xffffff,1.15);sun.position.set(-2600,topY+3600,2200);sun.target.position.set(200,floorY,0);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-3200,right:3200,top:3200,bottom:-3200,near:100,far:12000});sun.shadow.bias=-.0025;sun.shadow.normalBias=14;sun.shadow.radius=3;root.add(sun,sun.target);

 let lastHits='';
 function update({nose=0,gauge:g=[],hits=[],fingerWidth=10}={}){
  ram.position.y=nose+ph;
  const anchorTop=nose+ph+uh+575,len=Math.max(1,beamBottom-anchorTop);for(const b of belts){b.position.y=anchorTop;b.scale.y=len;}
  const pts=g.length?g:[{x:525,y:-50,z:-100},{x:525,y:-50,z:100}];
  const xc=Math.min(800,Math.max(...pts.map(p=>p.x))+230),minY=Math.min(...pts.map(p=>p.y)),yb=minY-92;
  bar.position.set(xc,yb,0);
  carriages.forEach(c=>c.position.set(xc,gy0+86,c.userData.z));
  columns.forEach(c=>{c.position.set(xc,gy0+148,c.userData.z);c.scale.y=Math.max(1,yb-125-(gy0+148));});
  fingers.forEach((f,i)=>{const p=pts[Math.min(i,pts.length-1)],sd=p.supportDepth??12,dx=p.x,dy=p.y,top=yb+62;
   f.group.position.set(0,0,p.z);
   f.car.position.set(xc,yb,0);f.cap.position.set(xc,yb,0);
   f.ledge.position.set(dx,dy,0);f.ledge.scale.x=Math.max(1,sd);f.ledge.scale.z=Math.max(.2,fingerWidth/12);
   const bodyEnd=xc-20,armLen=Math.max(1,bodyEnd-(dx+35)),w=Math.max(.2,fingerWidth/12);f.body.position.set(dx+35,dy,0);f.body.scale.x=armLen;f.body.scale.z=Math.max(fingerWidth,20)/20;
   f.nose.position.set(dx,dy,0);f.tipBase.position.set(dx,dy,0);f.nose.scale.z=f.tipBase.scale.z=w;
   f.slots.forEach((sl,k)=>{const x=dx+35+22+k*26;sl.visible=x+8<bodyEnd-40;sl.position.set(x,dy,0);});
   const bx=dx+35+Math.min(armLen*.3,armLen-20);f.block.position.set(bx,dy,0);f.knob.position.set(bx,dy,0);f.block.visible=armLen>60;f.knob.visible=false;
   f.riser.position.set(xc,top,0);f.riser.scale.y=Math.max(1,dy-6-top);});
  const key=hits.join('|');if(key!==lastHits){lastHits=key;for(const [k,meshes] of keyed)for(const mesh of meshes)mesh.material=hits.includes(k)?M.hit:mesh.userData.base;}
 }
 function dispose(){root.traverse(o=>{o.geometry?.dispose();});owned.forEach(t=>t.dispose());root.removeFromParent();}
 update();
 return {group:root,update,dispose,floorY,bedTop,topY,sun};
}
