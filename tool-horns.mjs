// Horn segments (WILA /2 and /11 sets: 100 mm horn left + right). At each end of a punch station the
// working tip continues to the end, while the body above the horn height is set back by the horn reach.
// Two horned stations side by side therefore leave a window above the tip line where box side walls
// can pass towards the machine. Bottom tools have no horns (as in WILA's sets).
import {installedSegments} from './tool-stations.mjs';
function clip(poly,y,keepBelow){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=keepBelow?a[1]<=y:a[1]>=y,ib=keepBelow?b[1]<=y:b[1]>=y;if(ia)out.push(a);if(ia!==ib){const u=(y-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*u,y]);}}return out;}
export function toolPieces(t,profiles){
 const out=[],horns=t.horns,stations=t.stations?.length?t.stations:[{segments:installedSegments(t)}];
 const tipY=Math.min(...profiles.punch.map(p=>p[1]));
 for(const st of stations){const segs=st.segments??[];segs.forEach((seg,i)=>{
  out.push({name:'Die',poly:profiles.die,length:seg.length,center:seg.center});
  if(!horns||!(horns.reach>0)){out.push({name:'Punch',poly:profiles.punch,length:seg.length,center:seg.center});return;}
  const cut=tipY+Math.max(2,horns.height),tip=clip(profiles.punch,cut,true),body=clip(profiles.punch,cut,false);
  if(tip.length>2)out.push({name:'Punch',poly:tip,length:seg.length,center:seg.center});
  let lo=seg.center-seg.length/2,hi=seg.center+seg.length/2;if(i===0)lo+=horns.reach;if(i===segs.length-1)hi-=horns.reach;
  if(body.length>2&&hi-lo>1)out.push({name:'Punch',poly:body,length:hi-lo,center:(lo+hi)/2,horned:true});
 });}
 return out;
}
