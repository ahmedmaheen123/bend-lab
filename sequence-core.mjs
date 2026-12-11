export const rad=a=>a*Math.PI/180;
export const presets={hat:{lengths:[20,35,100,35,20],angles:[90,-90,-90,90],radii:[1,1,1,1],order:[0,3,1,2]},u:{lengths:[40,100,40],angles:[90,90],radii:[1,1],order:[0,1]},z:{lengths:[35,50,35],angles:[90,-90],radii:[1,1],order:[0,1]}};
export function validateProfile(m){if(m.angles.length<1||m.angles.length>8||m.lengths.length!==m.angles.length+1||m.radii.length!==m.angles.length)throw Error('Use between 1 and 8 bends, with one straight length between bends.');if(!Number.isFinite(m.thickness)||m.thickness<.2||m.thickness>6||!Number.isFinite(m.width)||m.width<10||m.width>3000)throw Error('Geometry range: thickness 0.00787–0.23622 in and width 0.39370–118.11024 in. Tool capacity is checked separately.');if(m.lengths.some(x=>!Number.isFinite(x)||x<5||x>500))throw Error('Straight lengths must be 0.19685–19.68504 in.');if(m.angles.some(x=>!Number.isFinite(x)||Math.abs(x)<1||Math.abs(x)>94))throw Error('Bend rotations must be ±1–94° for this punch.');if(m.radii.some(x=>!Number.isFinite(x)||x<1||x>20))throw Error('Inside radii must be 0.03937–0.78740 in.');if(m.kFactors&&(m.kFactors.length!==m.angles.length||m.kFactors.some(k=>!Number.isFinite(k)||k<0||k>1)))throw Error('Each K-factor must be between 0 and 1 (empirical values above 0.5 need review).');if(new Set(m.order).size!==m.angles.length||m.order.some(i=>!Number.isInteger(i)||i<0||i>=m.angles.length))throw Error('Every bend must appear once in the sequence.');return m;}
export const bendAllowance=(m,i)=>Math.abs(rad(m.angles[i]))*(m.radii[i]+(m.kFactors?.[i]??.5)*m.thickness);
export const midArcLength=(m,i,a)=>bendAllowance(m,i)+(.5-(m.kFactors?.[i]??.5))*m.thickness*Math.abs(a);
export function flatLength(m){return m.lengths.reduce((a,b)=>a+b,0)+m.angles.reduce((a,b,i)=>a+bendAllowance(m,i),0);}
export function profileAt(m,fractions){let x=0,y=0,h=0;const points=[{x,y,h,bend:-1}],zones=[],segments=[];const append=(bend)=>points.push({x,y,h,bend});for(let i=0;i<m.lengths.length;i++){const from=points.length-1;x+=m.lengths[i]*Math.cos(h);y+=m.lengths[i]*Math.sin(h);append(-1);segments.push({from,to:points.length-1});if(i===m.angles.length)break;const a=rad(m.angles[i])*fractions[i],L=midArcLength(m,i,a),sx=x,sy=y,sh=h,start=points.length-1;for(let j=1;j<=32;j++){const q=a*j/32;if(Math.abs(a)<1e-8){x=sx+L*j/32*Math.cos(sh);y=sy+L*j/32*Math.sin(sh);}else{x=sx+L/a*(Math.sin(sh+q)-Math.sin(sh));y=sy-L/a*(Math.cos(sh+q)-Math.cos(sh));}h=sh+q;append(i);}zones.push({start,end:points.length-1,mid:start+16,angle:a});}return {points,zones,segments};}
export function progressFractions(m,step,p){const f=m.angles.map(()=>0);m.order.forEach((id,i)=>{f[id]=i<step?1:i===step?p:0;});return f;}
export const machineSpec={name:'SafanDarley E-Brake 100-3100 Premium',forceKN:1000,length:3060,stroke:300,opening:590,source:'https://safandarley.com/uk/products/electronic-press-brakes/e-brake-premium-35-130t'};
export function trialTools(m){return {v:Math.max(8,Math.ceil(m.thickness*8)),punchR:1,punchH:100,dieH:60,length:3060,punchAngle:86,dieAngle:86,...m.tools};}
export function toolProfiles(noseY=0,t={v:8,punchR:1,punchH:100,dieH:60}){
 const pa=t.punchAngle??86,da=t.dieAngle??86;
 const r=t.punchR,q=rad(90-pa/2),nx=r*Math.sin(q),rise=r*(1-Math.cos(q)),flare=(Math.min(35,t.punchH)-rise)*Math.tan(rad(pa/2))+nx;
 let punch=[[-flare,noseY+t.punchH],[flare,noseY+t.punchH],[flare,noseY+Math.min(35,t.punchH)],[nx,noseY+rise]];
 for(let i=1;i<=32;i++){const u=q-2*q*i/32;punch.push([r*Math.sin(u),noseY+r*(1-Math.cos(u))]);}
 punch.push([-flare,noseY+Math.min(35,t.punchH)]);
 if(t.profile==='BIU-233'){const k=(t.punchH||200)/200,tip=punch.slice(3,36);punch=[[-50,noseY+200*k],[10,noseY+200*k],[10,noseY+170*k],[-20,noseY+140*k],[-20,noseY+65*k],[nx,noseY+rise],...tip.slice(1),[-50,noseY+60*k]];}
 if(t.profile==='FLAT'){const w=(t.punchWidth??30)/2;punch=[[-w,noseY+t.punchH],[w,noseY+t.punchH],[w,noseY],[-w,noseY]];}
 if(t.profile==='GN'){const H=t.punchH,D=t.throat??40,c=25,sq=Math.sin(rad(pa/2)),cq=Math.cos(rad(pa/2)),s1=(c-nx-rise)/(sq+cq),F=[nx+sq*s1,rise+cq*s1],G=[-nx-sq*20,rise+cq*20],o=G[0]+G[1],tip=punch.slice(3,36);
  punch=[[-15,noseY+H],[15,noseY+H],[15,noseY+H-25],[-D,noseY+H-70],[-D,noseY+D+c],[F[0],noseY+F[1]],...tip,[G[0],noseY+G[1]],[-(D+30),noseY+D+30+o],[-(D+30),noseY+H-60],[-15,noseY+H-25]];}
 const half=t.v/2,outer=t.dieWidth?t.dieWidth/2:half+12,depth=half>0&&da<179?half/Math.tan(rad(da/2)):0;
 let die=[[-outer,-t.dieH],[-outer,0],[-half,0],[0,-depth],[half,0],[outer,0],[outer,-t.dieH]];
 if(t.dieProfile==='FLAT')die=[[-outer,-t.dieH],[-outer,0],[outer,0],[outer,-t.dieH]];
 if(t.dieProfile==='U'){const ud=Math.min(t.uDepth??half*4,t.dieH-5);die=[[-outer,-t.dieH],[-outer,0],[-half,0],[-half,-ud],[half,-ud],[half,0],[outer,0],[outer,-t.dieH]];}
 if(t.outline?.length>2)punch=t.outline.map(([x,y])=>[x,noseY+y]);
 if(t.reliefToOperator)punch=punch.map(([x,y])=>[-x,y]);
 return {die,punch};
}
function centeredStation(m,step,p){const f=progressFractions(m,step,p),shape=profileAt(m,f),id=m.order[step],zone=shape.zones[id],mid=shape.points[zone.mid],flip=Math.sign(m.angles[id]),rot=-mid.h,c=Math.cos(rot),s=Math.sin(rot),b=Math.abs(zone.angle)/2,L=midArcLength(m,id,zone.angle),rn=b>1e-8?L/(2*b):0,cx=trialTools(m).v/2;const d=b>1e-8?cx*Math.tan(b)-(rn+m.thickness/2)/Math.cos(b)+rn:-m.thickness/2;const transform=v=>{const dx=v.x-mid.x,dy=v.y-mid.y;return {...v,x:c*dx-s*dy,y:flip*(s*dx+c*dy)-d,h:flip*(v.h+rot)};};const points=shape.points.map(transform),nose=-d+m.thickness/2;return {...shape,points,id,nose,flip,tool:toolProfiles(nose,trialTools(m)),included:180-Math.abs(m.angles[id])*p};}
export function feedForBend(m,id){
 const arc=i=>bendAllowance(m,i);
 let left=m.lengths.slice(0,id+1).reduce((a,b)=>a+b,0)+arc(id)/2;
 for(let i=0;i<id;i++)left+=arc(i);
 const right=flatLength(m)-left;
 const sign=m.feedOverrides?.[id]??(left>=right?1:-1);
 return {sign,frontSide:sign===1?'left end':'right end',rearSide:sign===1?'right end':'left end',frontLength:sign===1?left:right,rearLength:sign===1?right:left};
}
export function station(m,step,p){
 const g=centeredStation(m,step,p),feed=feedForBend(m,g.id);
 if(feed.sign<0)g.points=g.points.map(v=>({...v,x:-v.x,h:Math.PI-v.h}));
 const setup=p===0?g:centeredStation(m,step,0);
 let rear=feed.sign===1?setup.points.at(-1):setup.points[0];
 // The setup pose must use the same feed orientation for the complete stroke.
 if(p!==0&&feed.sign<0)rear={...rear,x:-rear.x};
 const retract=Number.isFinite(m.gaugeRetract)?m.gaugeRetract:25;
 const gauge={setupX:rear.x,setupY:rear.y,x:rear.x+retract*Math.min(1,p/.2),y:rear.y,retract,reachable:rear.x>4};
 return {...g,feed,gauge};
}
export function insidePolygon(x,y,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))inside=!inside;}return inside;}
function cross(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
export function selfCrossing(pts){for(let i=0;i<pts.length-1;i++)for(let j=i+2;j<pts.length-1;j++){const a=pts[i],b=pts[i+1],c=pts[j],d=pts[j+1];if(cross(a,b,c)*cross(a,b,d)<-1e-8&&cross(c,d,a)*cross(c,d,b)<-1e-8)return true;}return false;}
export function screenOrder(m,order=m.order,onlyStep=null){const test={...m,order},issues=[];for(let step=0;step<order.length;step++){if(onlyStep!==null&&step!==onlyStep)continue;const hits=new Set();for(const p of Array.from({length:11},(_,i)=>i/10)){const g=station(test,step,p);if(m.checkGauge===true&&!g.gauge.reachable)hits.add('rear free edge is not accessible to the trial backgauge');if(selfCrossing(g.points))hits.add('sheet crosses itself');for(let i=0;i<g.points.length-1;i++){const a=g.points[i],b=g.points[i+1],steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)));for(let j=0;j<=steps;j++){const u=j/steps,x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u,h=a.h+(b.h-a.h)*u;for(const offset of [-.49,.49]){const xx=x-Math.sin(h)*m.thickness*offset,yy=y+Math.cos(h)*m.thickness*offset;if(insidePolygon(xx,yy,g.tool.punch))hits.add('possible punch-body overlap');if(insidePolygon(xx,yy,g.tool.die))hits.add('possible die-body overlap');if(m.checkGauge===true&&p>.2&&xx>g.gauge.x+.1&&xx<g.gauge.x+25&&yy>g.gauge.y-4&&yy<g.gauge.y)hits.add('possible overlap with trial backgauge finger');}}}}if(hits.size)issues.push({step:step+1,bend:order[step],reasons:[...hits]});}return issues;}
