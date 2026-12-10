'use strict';
// User-supplied tooling. Coordinates are mm, y positive downward.
const tooling={punchH:98,punchAngle:86,punchR:1,dieH:55,v:6,dieAngle:30,shoulderR:1,punchRating:65,dieRating:80};
let toolMode=true,toolFull=false;
const sheetRender=render,originalSetView=setView;
function toolGeometry(s,p){
 const maxAngle=180-tooling.punchAngle;
 const target=Math.min(s.angleNumber,maxAngle),forming=Math.max(0,(p-.15)/.85);
 const a=target*forming*Math.PI/180,b=a/2,ba=calculate(s).ba;
 const rn=a>1e-7?ba/a:0,outerOffset=(1-s.kfactor)*s.thickness;
 const shoulderX=tooling.v/2+tooling.shoulderR*(1-Math.sin(Math.PI/12))/Math.cos(Math.PI/12);
 const d=a>1e-7?1+shoulderX*Math.tan(b)-(1+rn+outerOffset)/Math.cos(b)+rn:-outerOffset;
 const neutral=[],inside=[],outside=[];
 function add(x,y,phi){neutral.push([x,y]);inside.push([x+s.kfactor*s.thickness*Math.sin(phi),y-s.kfactor*s.thickness*Math.cos(phi)]);outside.push([x-outerOffset*Math.sin(phi),y+outerOffset*Math.cos(phi)]);}
 const xT=a>1e-7?rn*Math.sin(b):ba/2,yT=a>1e-7?d-rn*(1-Math.cos(b)):d;
 add(-xT-s.flangeA*Math.cos(b),yT-s.flangeA*Math.sin(b),b);
 for(let i=0;i<=64;i++){const u=-b+2*b*i/64;add(a>1e-7?rn*Math.sin(u):-ba/2+ba*i/64,a>1e-7?d-rn*(1-Math.cos(u)):d,-u);}
 add(xT+s.flangeB*Math.cos(b),yT-s.flangeB*Math.sin(b),-b);
 const contactX=shoulderX-Math.sin(b),contactY=1-Math.cos(b);
 const outerTangentX=a>1e-7?(rn+outerOffset)*Math.sin(b):ba/2;
 const contactLeg=(contactX-outerTangentX)/Math.max(.0001,Math.cos(b));
 const supported=contactLeg>=-1e-6&&contactLeg<=Math.min(s.flangeA,s.flangeB);
 const noseY=d-s.kfactor*s.thickness-5*Math.max(0,1-p/.15);
 return {a,b,d,neutral,inside,outside,noseY,contactX,contactY,supported,target};
}
function renderTools(){
 const s=state,g=toolGeometry(s,progress),scale=toolFull?2.12:13;
 const X=x=>425+x*scale,Y=y=>(toolFull?306:248)+y*scale;
 const pts=arr=>arr.map(([x,y])=>`${X(x).toFixed(3)},${Y(y).toFixed(3)}`).join(' ');
 const poly=(arr,fill,stroke='#738b97')=>`<polygon points="${pts(arr)}" fill="${fill}" stroke="${stroke}" stroke-width="1.1"/>`;
 const text=(x,y,t,fill='#c3d3da',size=13)=>`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-family="sans-serif">${t}</text>`;
 // Die shoulders are circular fillets tangent to the top face and 30-degree cavity.
 const cx=3+(1-Math.sin(Math.PI/12))/Math.cos(Math.PI/12),die=[[-8,55],[-8,0],[-cx,0]];
 for(let i=0;i<=24;i++){const q=i/24*75*Math.PI/180;die.push([-cx+Math.sin(q),1-Math.cos(q)]);}
 die.push([0,3/Math.tan(Math.PI/12)]);
 for(let i=24;i>=0;i--){const q=i/24*75*Math.PI/180;die.push([cx-Math.sin(q),1-Math.cos(q)]);}
 die.push([8,0],[8,55]);
 let out=`<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#49616d" stroke-width="1"/></pattern></defs>`;
 out+=poly(die,'#263f4c');out+=poly(die,'url(#hatch)');
 // Tool working heights are exact; body relief and mounting details are approximate.
 if(toolFull)out+=poly([[-12.5,55],[-12.5,68],[12.5,68],[12.5,55]],'#20343f');
 const tip=g.noseY,tan=Math.tan(43*Math.PI/180),q=Math.PI/2-43*Math.PI/180;
 const noseX=Math.sin(q),noseRise=1-Math.cos(q),flare=(8-noseRise)*tan+noseX;
 const punch=[[-flare,tip-8],[-31,tip-40],[-31,tip-80],[-35,tip-80],[-35,tip-98],[15,tip-98],[15,tip-82],[-16,tip-66],[-16,tip-42],[flare,tip-8],[noseX,tip-noseRise]];
 for(let i=1;i<=40;i++){const u=q-2*q*i/40;punch.push([Math.sin(u),tip-1+Math.cos(u)]);}
 out+=poly(punch,'#70838d','#a8bac3');
 out+=poly([...g.inside,...g.outside.slice().reverse()],'#c2ee57','#e5ffb0');
 out+=`<polyline points="${pts(g.neutral)}" fill="none" stroke="#405a1b" stroke-width="1" stroke-dasharray="5 4"/>`;
 if(g.supported&&progress>=.15){for(const sign of [-1,1])out+=`<circle cx="${X(sign*g.contactX)}" cy="${Y(g.contactY)}" r="3.5" fill="#ffbf6a"/>`;}
 if(toolFull){out+=`<g stroke="#8298a3" stroke-width="1"><path d="M${X(-45)},${Y(tip)}h-8V${Y(tip-98)}h8M${X(23)},${Y(0)}h8V${Y(55)}h-8" fill="none"/></g>`;out+=text(X(-70),Y(tip-49),'H3.8583 in');out+=text(X(29),Y(29),'H2.1654 in');}
 else {out+=text(36,102,'PUNCH 86° · R0.0394 in');out+=text(36,411,'DIE V0.2362 · 30° · R0.0394 in');out+=`<path d="M${X(-3)},${Y(14)}V${Y(15)}H${X(3)}V${Y(14)}" stroke="#a2b8c2" fill="none"/>`;out+=text(X(-2.5),Y(17),'V = 0.2362 in');}
 out+=`<rect x="20" y="17" width="276" height="61" rx="7" fill="#15242d" fill-opacity=".92"/>`;
 out+=text(34,43,`${(g.a*180/Math.PI).toFixed(1)}° bend / ${(180-g.a*180/Math.PI).toFixed(1)}° included`,'#c2ee57',17);
 out+=text(34,65,progress<.15?'Approach':s.angleNumber>94&&progress===1?'Stopped at punch-angle limit':'Prescribed air-bend geometry');
 $('scene').innerHTML=out;$('scene').style.cursor='default';$('progress').value=String(Math.round(progress*100));$('progressLabel').textContent=Math.round(progress*100)+'%';
}
function toolMessages(){const s=state,w=[];
 if(s.angleNumber>94)w.push('Requested bend exceeds the 86° punch tip envelope. Tool animation stops at 94° bend (86° included); calculations below still use your requested target.');
 if(s.radius<1)w.push('Assumed part radius is smaller than the R0.0394 in punch. Increase part R; this setting is not compatible with the rigid punch model.');
 const ratio=6/s.thickness;if(ratio<6)w.push(`V/thickness = ${ratio.toFixed(1)}. This is narrower than the common 6–8× mild-steel air-bending guideline; verify tooling and material suitability.`);
 if(!toolGeometry(s,1).supported)w.push('The prescribed bend arc or short legs do not support the sheet on both die shoulders. This geometry is outside this contact model.');
 $('toolStatus').textContent=w.length?w.join(' '):'Trial geometry · 0.0394 in sheet is an assumed starting point. Confirm the actual material, thickness, and formed radius before machine setup.';
 $('toolStatus').classList.toggle('warning',w.length>0);
 $('ratedLoad').textContent=`At ${inch(s.width)} in bend width: ${(65*s.width/1000).toFixed(2)} ton (scaled rating)`;
}
render=function(){if(toolMode)renderTools();else {sheetRender();$('scene').style.cursor='grab';}toolMessages();};
setView=function(v){toolMode=false;$('viewTool').classList.remove('active');$('viewTool').setAttribute('aria-pressed','false');$('toolZoom').hidden=true;originalSetView(v);};
function openToolView(){stop();toolMode=true;mode='tool';$('viewTool').classList.add('active');$('viewTool').setAttribute('aria-pressed','true');for(const id of ['view3d','view2d']){$(id).classList.remove('active');$(id).setAttribute('aria-pressed','false');}$('toolZoom').hidden=false;$('viewHint').textContent='Side view · approximate tool bodies';render();}
$('viewTool').onclick=openToolView;$('toolZoom').onclick=()=>{toolFull=!toolFull;$('toolZoom').textContent=toolFull?'Bend close-up':'Full tools';render();};
const resetBase=$('reset').onclick;$('reset').onclick=()=>{resetBase();toolFull=false;$('toolZoom').textContent='Full tools';openToolView();};
$('home').onclick=()=>{if(toolMode){toolFull=false;$('toolZoom').textContent='Full tools';}else{yaw=-.62;pitch=.5;}render();};
openToolView();
