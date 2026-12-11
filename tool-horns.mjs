// WILA horn segments (as in the catalogue drawing for BIU/OZU-XXX/9 and /11): each end piece carries a notch at its
// outer end — the tip strip runs to the end (0.394" / 10 mm tall), above it a R 0.984" (25 mm) half-round notch, and the
// full body again above the notch. Horn-left and horn-right pieces butt together; dies have no horns.
import {installedSegments} from './tool-stations.mjs';
function clip(poly,y,keepBelow){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=keepBelow?a[1]<=y:a[1]>=y,ib=keepBelow?b[1]<=y:b[1]>=y;if(ia)out.push(a);if(ia!==ib){const u=(y-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*u,y]);}}return out;}
const band=(poly,y0,y1)=>clip(clip(poly,y0,false),y1,true);
export function toolPieces(t,profiles){
 const out=[],stations=t.stations?.length?t.stations:[{segments:installedSegments(t)}],h=t.horns;
 const tipY=Math.min(...profiles.punch.map(p=>p[1])),topY=Math.max(...profiles.punch.map(p=>p[1]));
 for(const st of stations){
  for(const seg of st.segments??[])out.push({name:'Die',poly:profiles.die,length:seg.length,center:seg.center});
  const psegs=h&&st.punchSegments?st.punchSegments:(st.segments??[]);
  for(const seg of psegs){
   if(!seg.horn){out.push({name:'Punch',poly:profiles.punch,length:seg.length,center:seg.center});continue;}
   const T=h.tip??10,R=h.radius??25,yc=tipY+T+R,lo=seg.center-seg.length/2,hi=seg.center+seg.length/2,cut=seg.horn==='left';
   const add=(y0,y1,depth)=>{const poly=band(profiles.punch,y0,y1);if(poly.length<3)return;const a=cut?lo+depth:lo,b=cut?hi:hi-depth;if(b-a>.5)out.push({name:'Punch',poly,length:b-a,center:(a+b)/2,horned:depth>0});};
   add(tipY,tipY+T,0);
   const n=12;for(let i=0;i<n;i++){const y0=tipY+T+2*R*i/n,y1=tipY+T+2*R*(i+1)/n,far=Math.max(Math.abs(y0-yc),Math.abs(y1-yc));add(y0,y1,Math.sqrt(Math.max(0,R*R-far*far)));}
   add(tipY+T+2*R,topY,0);
  }
 }
 return out;
}
