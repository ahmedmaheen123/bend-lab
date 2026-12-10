(function(){
 // Illustrative machine envelope, not a manufacturer CAD model. Coordinates in mm, y up.
 function boxes(nose,tools={},machine={}){const ph=tools.punchH??100,dh=tools.dieH??60;if(machine.profile==='100-3100'){const L=3100,uh=machine.upperHolder,lh=machine.lowerHolder;return [
{name:'WILA OB-II-HC hydraulic lower holder',size:[87,lh,L],at:[0,-dh-lh/2,0]},
{name:'WILA NSCL-II-HC hydraulic clamp',size:[machine.clampWidth??88,uh,L],at:[0,nose+ph+uh/2,0]},
{name:'Moving ram',size:[160,300,L],at:[-33,nose+ph+uh+150,0]},
{name:'Fixed lower bed',size:[350,430,L],at:[90,-dh-lh-215,0]},
{name:'Left frame column',size:[530,1900,180],at:[300,250,-1950]},
{name:'Right frame column',size:[530,1900,180],at:[300,250,1950]},
{name:'Upper crossbeam',size:[620,250,4080],at:[190,1625,0]},
{name:'Rear housing',size:[100,1100,3100],at:[950,315,0]}];}return [
 {name:'Lower die holder',size:[80,150,3060],at:[0,-dh-75,0],color:[.23,.28,.32]},
 {name:'Fixed lower bed',size:[350,430,3060],at:[90,-dh-360,0],color:[.20,.29,.35]},
 {name:'Lower plinth',size:[650,140,3320],at:[160,-705,0],color:[.14,.20,.24]},
 {name:'Moving punch clamp',size:[70,30,3060],at:[-10,nose+ph+15,0],color:[.22,.27,.30]},
 {name:'Moving ram',size:[190,310,3060],at:[30,nose+ph+185,0],color:[.25,.28,.30]},
 {name:'Left frame column',size:[530,1570,180],at:[240,150,-1610],color:[.25,.28,.30]},
 {name:'Right frame column',size:[530,1570,180],at:[240,150,1610],color:[.25,.28,.30]},
 {name:'Upper crossbeam',size:[620,250,3400],at:[190,935,0],color:[.25,.28,.30]},
 {name:'Rear housing',size:[100,1100,3040],at:[470,315,0],color:[.19,.27,.31]},
 {name:'Left lime cap',size:[540,510,185],at:[235,780,-1610],color:[.73,.85,.13]},
 {name:'Right lime cap',size:[540,510,185],at:[235,780,1610],color:[.73,.85,.13]},
 {name:'Controller arm',size:[70,70,330],at:[-210,175,1760],color:[.23,.29,.32]},
 {name:'Control housing',size:[70,270,230],at:[-260,250,1880],color:[.14,.21,.26]},
 {name:'Control screen',size:[4,205,170],at:[-298,260,1880],color:[.17,.47,.56]}
 ].map(b=>{if(!b.name.startsWith('Moving')&&b.at[1]>500){const scale=(machine.height??2692.4)/2692.4;return {...b,at:[b.at[0],b.at[1]*scale,b.at[2]]};}return b;});}
 globalThis.BendMachine={boxes};
})();
