import * as THREE from './vendor/three.module.js';
const materials={body:new THREE.MeshStandardMaterial({color:0x35424c,roughness:.54,metalness:.2}),cover:new THREE.MeshStandardMaterial({color:0xabc72e,roughness:.4,metalness:.12}),silver:new THREE.MeshStandardMaterial({color:0xc5cdd4,roughness:.3,metalness:.72}),dark:new THREE.MeshStandardMaterial({color:0x17222c,roughness:.65}),screen:new THREE.MeshStandardMaterial({color:0x234b60,emissive:0x102b37,roughness:.3}),label:new THREE.MeshBasicMaterial({color:0xdbe4eb})};
export function addMachinePart(group,b,override){const geometry=b.cylinder?new THREE.CylinderGeometry(b.cylinder,b.cylinder,b.size[1],16):new THREE.BoxGeometry(...b.size),material=override??materials[b.finish??(b.name.includes('holder')?'silver':'body')],mesh=new THREE.Mesh(geometry,material);mesh.position.set(...b.at);if(b.rotation)mesh.rotation.set(...b.rotation);group.add(mesh);return mesh;}
// Illustrated reconstruction, not vendor CAD. Cosmetic panels do not replace collision envelopes.
export function machineDetails(nose,t,m){if(m.profile!=='100-3100')return [];const parts=[
{name:'Left green cap',size:[540,520,200],at:[285,1110,-1950],finish:'cover'},
{name:'Right green cap',size:[540,520,200],at:[285,1110,1950],finish:'cover'},
{name:'Ram fascia cap',size:[18,190,3040],at:[-72,nose+t.punchH+m.upperHolder+160,0],finish:'cover'},
{name:'Lower bed fascia cap',size:[16,240,3040],at:[-93,-t.dieH-m.lowerHolder-200,0],finish:'body'},
{name:'Lower plinth',size:[700,140,4080],at:[230,-690,0],finish:'dark'},
{name:'Controller arm cap',size:[55,55,380],at:[-240,400,1770],finish:'silver'},
{name:'Control screen housing',size:[85,330,260],at:[-280,340,1900],finish:'dark'},
{name:'Control screen',size:[4,250,200],at:[-325,355,1900],finish:'screen'},
{name:'Controller button cap',size:[5,16,16],at:[-326,205,1900],finish:'cover'}];
// Close visual reconstruction from the 2019 100-3100 manual. The manual gives
// the machine envelope, but not detailed sheet-metal panel or backgauge profiles.
parts.push(
 {name:'Upper front fascia',size:[24,155,3820],at:[-126,1630,0],finish:'cover'},
 {name:'Upper rear fascia',size:[22,125,3740],at:[500,1640,0],finish:'cover'},
 {name:'Upper top skin',size:[590,28,3760],at:[205,1735,0],finish:'cover'},
 {name:'Operator side trim left',size:[38,1220,470],at:[-45,550,-1790],finish:'cover'},
 {name:'Operator side trim right',size:[38,1220,470],at:[-45,550,1790],finish:'cover'},
 {name:'Left end housing',size:[610,760,245],at:[250,1350,-1840],finish:'cover'},
 {name:'Right end housing',size:[610,760,245],at:[250,1350,1840],finish:'cover'},
 {name:'Left upper drive shroud',size:[500,210,520],at:[760,1610,-1320],finish:'dark'},
 {name:'Right upper drive shroud',size:[500,210,520],at:[760,1610,1320],finish:'dark'},
 {name:'Left motor cover',size:[380,170,260],at:[830,1410,-1300],finish:'body'},
 {name:'Right motor cover',size:[380,170,260],at:[830,1410,1300],finish:'body'},
 {name:'Rear cabinet main',size:[470,950,3000],at:[830,250,0],finish:'body'},
 {name:'Rear cabinet top cap',size:[490,38,3050],at:[820,744,0],finish:'dark'},
 {name:'Rear electrical cabinet door',size:[20,720,1240],at:[1070,280,-700],finish:'body'},
 {name:'Rear service cabinet door',size:[20,720,1240],at:[1070,280,620],finish:'body'},
 {name:'Rear cabinet door seam',size:[4,690,5],at:[1082,280,-40],finish:'dark'},
 {name:'Cabinet handle left',size:[16,110,24],at:[1088,300,-1140],finish:'dark'},
 {name:'Cabinet handle right',size:[16,110,24],at:[1088,300,180],finish:'dark'},
 {name:'Front lower apron',size:[26,250,3100],at:[-112,-410,0],finish:'dark'},
 {name:'Front bed ledge',size:[440,38,3160],at:[-70,-90,0],finish:'silver'},
 {name:'Bed end cover left',size:[360,520,190],at:[60,-280,-1650],finish:'cover'},
 {name:'Bed end cover right',size:[360,520,190],at:[60,-280,1650],finish:'cover'},
 {name:'Backgauge X rail left',size:[590,42,80],at:[520,-400,-1400],finish:'silver'},
 {name:'Backgauge X rail right',size:[590,42,80],at:[520,-400,1400],finish:'silver'},
 {name:'Backgauge lead screw left',cylinder:13,size:[26,520,26],at:[500,-345,-1400],rotation:[Math.PI/2,0,0],finish:'silver'},
 {name:'Backgauge lead screw right',cylinder:13,size:[26,520,26],at:[500,-345,1400],rotation:[Math.PI/2,0,0],finish:'silver'},
 {name:'Backgauge rear beam',size:[80,105,3100],at:[690,-255,0],finish:'body'},
 {name:'Backgauge beam top strip',size:[92,16,3040],at:[680,-195,0],finish:'silver'},
 {name:'Backgauge linear guide',size:[42,30,3000],at:[620,-150,0],finish:'silver'},
 {name:'Backgauge left carriage',size:[150,125,135],at:[420,-320,-520],finish:'dark'},
 {name:'Backgauge right carriage',size:[150,125,135],at:[420,-320,520],finish:'dark'},
 {name:'Backgauge left stop finger',size:[28,110,50],at:[180,-65,-520],finish:'silver'},
 {name:'Backgauge right stop finger',size:[28,110,50],at:[180,-65,520],finish:'silver'},
 {name:'Backgauge left stop pin',cylinder:9,size:[18,38,18],at:[160,-15,-520],finish:'dark'},
 {name:'Backgauge right stop pin',cylinder:9,size:[18,38,18],at:[160,-15,520],finish:'dark'},
 {name:'Support arm left',size:[760,42,54],at:[-460,-55,-780],finish:'silver'},
 {name:'Support arm right',size:[760,42,54],at:[-460,-55,780],finish:'silver'},
 {name:'Support arm left upright',size:[56,270,56],at:[-90,-220,-780],finish:'body'},
 {name:'Support arm right upright',size:[56,270,56],at:[-90,-220,780],finish:'body'},
 {name:'Light guard left upright',size:[38,620,38],at:[-245,130,-1720],finish:'dark'},
 {name:'Light guard right upright',size:[38,620,38],at:[-245,130,1720],finish:'dark'},
 {name:'Light guard upper beam',size:[32,36,3400],at:[-245,450,0],finish:'dark'},
 {name:'Controller swivel arm horizontal',size:[58,58,400],at:[-240,560,1720],finish:'silver'},
 {name:'Controller swivel arm drop',size:[58,250,58],at:[-240,430,1900],finish:'silver'},
 {name:'Controller display bezel',size:[10,284,234],at:[-337,360,1900],finish:'silver'},
 {name:'Hold-to-run pendant',size:[54,120,120],at:[-342,190,1900],finish:'dark'},
 {name:'Machine base front rail',size:[360,180,3820],at:[-10,-650,0],finish:'dark'},
 {name:'Machine base rear rail',size:[360,180,3820],at:[440,-650,0],finish:'dark'},
 {name:'Base cross member left',size:[750,150,170],at:[190,-650,-1710],finish:'body'},
 {name:'Base cross member right',size:[750,150,170],at:[190,-650,1710],finish:'body'}
);
for(const z of [-1950,1950]){parts.push({name:'Leveling foot cap',cylinder:85,size:[170,50,170],at:[280,-735,z],finish:'silver'});for(let i=0;i<7;i++)parts.push({name:'Vent slot cap',size:[5,10,120],at:[14,990+i*35,z],finish:'dark'});}
for(let z=-1450;z<=1450;z+=200){parts.push({name:'Upper clamp segment cap',size:[6,48,192],at:[-64,nose+t.punchH+m.upperHolder/2,z],finish:'silver'});parts.push({name:'Clamp fastener cap',cylinder:4,size:[8,5,8],at:[-69,nose+t.punchH+m.upperHolder/2,z],rotation:[0,0,Math.PI/2],finish:'dark'});}
return parts;}
