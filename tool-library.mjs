// WILA New Standard Premium tools that fit the E-Brake's New Standard upper clamps and lower holder.
// Every "wila" entry was read from WILA's own product page (wilatooling.com, checked 2026-12-10):
// working height H (mm), tip/die angle (deg), radius R (mm; punch tip or die shoulder),
// V-opening (mm, dies) and max load (metric t/m). Body widths are approximations for drawing and
// collision only; WILA's DXF outlines are not bundled. Gooseneck/relief shapes are not modelled
// except BIU-233 (hand-reconstructed profile from the original app).
const page=code=>`https://www.wilatooling.com/en-us/products/press-brake-tooling/new-standard-tooling/new-standard-premium/${code.toLowerCase()}/`;
const P=(code,H,angle,R,load,extra={})=>({code,kind:'punch',H,angle,R,load,source:'wila',url:page(code),...extra});
const D=(code,H,V,angle,R,load,extra={})=>({code,kind:'die',H,V,angle,R,load,width:extra.width??Math.max(25,Math.round(V*1.4+10)),source:'wila',url:page(code),...extra});

export const punches=[
 P('BIU-011',120,28,1,100),
 P('BIU-012',120,80,1,100),
 P('BIU-013',120,86,1,65),
 P('BIU-014',120,60,3,160),
 P('BIU-015',120,90,.6,60),
 P('BIU-021',163,28,1,70,{horns:true,knife:true,note:'Knife punch (28°) · horn end pieces (R 0.984" notch) in your shop'}),
 P('BIU-022',163,80,1,80),
 P('BIU-023',163,86,1,65),
 P('BIU-224',163,86,.6,45),
 P('BIU-226',163,45,1,40),
 P('BIU-024',163,60,3,160),
 P('BIU-026',163,80,3,140),
 P('BIU-221',163,28,3,100),
 P('BIU-222',163,60,6,160),
 P('BIU-031',200,28,1,60),
 P('BIU-032',200,80,1,80),
 P('BIU-029',163,28,3,160),
 P('BIU-033',200,86,1,50),
 P('BIU-036',200,90,1.2,100),
 P('BIU-038',200,60,12.5,225),
 // Kept from the original app: profile reconstructed from your supplied drawing (relief toward operator).
 P('BIU-233',200,80,3,90,{source:'original',profile:'BIU-233',reliefToOperator:true,horns:true,note:'Profile from the supplied drawing · horn end pieces in your shop'}),
 // H=200 / H=163 family read from WILA product pages (2026-12-11).
 P('BIU-034',200,60,3,160),
 P('BIU-035',200,90,.6,60),
 P('BIU-037',200,60,6,160),
 P('BIU-237',200,60,9.53,190),
 P('BIU-231',200,28,3,100),
 P('BIU-223',163,60,12.5,225),
 // 80° gooseneck family (same angle/radius/load pattern as BIU-233; heavy swan-neck bodies). Outline = BIU-233
 // shape scaled to the working height — approximate until WILA's outline DXF is loaded.
 P('BIU-235',200,80,6,130,{profile:'BIU-233',reliefToOperator:true,gooseneck:true,note:'Gooseneck — BIU-233 family outline (approximate)'}),
 P('BIU-225',163,80,3,90,{profile:'BIU-233',reliefToOperator:true,gooseneck:true,note:'Gooseneck — BIU-233 family outline scaled to H163 (approximate)'}),
 P('BIU-025',163,80,6,130,{profile:'BIU-233',reliefToOperator:true,gooseneck:true,note:'Gooseneck — BIU-233 family outline scaled to H163 (approximate)'}),
 // Hemming / flattening top tools (special: chosen by hand or by the hem rule, never by auto-select).
 P('BIU-051',120,28,1,50,{special:'hem',note:'Hemming: pre-bend + flatten with OZU-083 (max 1.5 mm)'}),
 P('BIU-053',200,28,1,100,{special:'hem',note:'Hemming: 28° pre-bend with flattening surface; pairs with OZU-381 / OZU-083'}),
 P('BIU-041',120,180,2,100,{special:'flatten',profile:'FLAT',width:30,note:'Flattening top tool (180°); pairs with OZU-384'}),
 // Generic goosenecks: WILA's product pages do not publish gooseneck throat geometry, so these use a
 // typical swan-neck outline (throat depth D from the tip line). Load the real tool's outline DXF to replace it.
 P('GN-163',163,86,1,50,{source:'generic',profile:'GN',throat:30,reliefToOperator:true,note:'Generic gooseneck, throat 30 mm (approximate outline)'}),
 P('GN-200',200,86,1,50,{source:'generic',profile:'GN',throat:45,reliefToOperator:true,note:'Generic gooseneck, throat 45 mm (approximate outline)'})
];
export const dies=[
 D('OZU-061',55,6,30,1,80),
 D('OZU-051',55,8,30,1,80),
 D('OZU-062',55,10,30,1,80,{width:25}),
 D('OZU-052',55,12,30,1,80),
 D('OZU-053',55,16,30,1.5,80),
 // Kept from the original app (your screenshot: H55 / V20 / R2).
 D('OZU-063',55,20,30,2,80,{width:35,source:'original',note:'From the supplied screenshot'}),
 D('OZU-361',100,6,30,2,80),
 D('OZU-351',100,8,30,2.5,80),
 D('OZU-352',100,12,30,3,80),
 D('OZU-353',100,16,30,3.5,80),
 D('OZU-363',100,20,30,4,80,{width:35}),
 D('OZU-354',100,24,30,5,80),
 D('OZU-329',100,40,40,8,125),
 D('OZU-325',100,40,80,8,125),
 D('OZU-330',100,50,30,10,150),
 // Hemming / flattening bottom tools (special).
 D('OZU-083',79,10,28,1,50,{special:'hem',dieProfile:'U',uDepth:59,width:60,note:'U-opening 10×59 mm: 28° pre-bend, flatten on top (50 t/m bend / 100 t/m flatten)'}),
 D('OZU-381',100,10,28,1,50,{special:'hem',dieProfile:'U',uDepth:60,width:60,note:'U-opening 10×60 mm: pre-bend, flatten on top (50 / 100 t/m)'}),
 D('OZU-384',100,0,180,0,100,{special:'flatten',dieProfile:'FLAT',width:60,note:'Flat-top flattening bottom tool; pairs with BIU-041'}),
 D('DDU-001',88,6,30,1,60,{special:'hem',width:63,url:'https://www.wilatooling.com/en-us/products/press-brake-tooling/new-standard-tooling/new-standard-pro/ddu-001/',note:'Spring flattening tool, V6/30°, closed H88'}),
 D('DDU-002',88,10,30,1,70,{special:'hem',width:63,url:'https://www.wilatooling.com/en-us/products/press-brake-tooling/new-standard-tooling/new-standard-pro/ddu-002/',note:'Spring flattening tool, V10/30°, closed H88'}),
 D('DDU-004',90,12,30,1,70,{special:'hem',width:65,url:'https://www.wilatooling.com/en-us/products/press-brake-tooling/new-standard-tooling/new-standard-pro/ddu-004/',note:'Spring flattening tool, V12/30°, closed H90'})
];
// Listed in the WILA catalogue but not yet checked against a product page: never auto-selected
// unless the person adds them with confirmed specs.
export const unverified=['BIU-001','BIU-002','BIU-003','BIU-004','BIU-016','BIU-137',
 'OZU-054','OZU-031','OZU-362','OZU-016','OZU-032','OZU-328','OZU-013','OZU-014','OZU-015','OZU-035','OZU-313','OZU-324','OZU-326','OZU-010','OZU-011','OZU-012','OZU-021','OZU-022','OZU-023','OZU-024','OZU-310','OZU-311','OZU-312','OZU-321','OZU-322','OZU-323','OZU-336','OZU-041','OZU-042','OZU-043','OZU-044','OZU-045','OZU-341','OZU-342','OZU-343','OZU-344','OZU-345','OZU-346'];

const byCode=new Map([...punches,...dies].map(t=>[t.code,t]));
export function tool(code){return byCode.get(String(code||'').trim().toUpperCase())??null;}
export function parseOwned(text){const codes=[...new Set(String(text||'').toUpperCase().match(/\b(BIU|OZU|DDU)-\d{3}\b/g)||[])];return {codes,known:codes.filter(c=>byCode.has(c)),unknown:codes.filter(c=>!byCode.has(c))};}
export function toolLabel(t){if(t.special)return `${t.code} · ${t.kind==='punch'?'H'+t.H+' / '+t.angle+'°':'H'+t.H+(t.V?' / V'+t.V:' / flat')} · ${t.special==='hem'?'HEMMING':'FLATTENING'}`;return t.kind==='punch'?`${t.code} · H${t.H} / ${t.angle}° / R${t.R} · ${t.load} t/m`:`${t.code} · H${t.H} / V${t.V} / ${t.angle}° / R${t.R} · ${t.load} t/m`;}
