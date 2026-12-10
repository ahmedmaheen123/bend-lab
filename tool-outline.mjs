// Read a punch outline (e.g. WILA's "Outlinedrawing BIU-xxx (DXF)") into a 2D profile used for
// drawing and collision: tip at (0,0), y up, trimmed at the tool's working height (the clamped
// tang above it is inside the holder envelope).
import {parseDXF} from './paired-core.mjs';
import {closedContours} from './contours.mjs';
const area=l=>Math.abs(l.reduce((s,p,i)=>{const q=l[(i+1)%l.length];return s+p[0]*q[1]-q[0]*p[1];},0)/2);
function largestLoop(segments){try{const l=closedContours(segments);if(l.length)return l[0];}catch(e){}return null;}
function clipBelow(poly,H){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=a[1]<=H,ib=b[1]<=H;if(ia)out.push(a);if(ia!==ib){const u=(H-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*u,H]);}}return out;}
export function outlineFromDXF(text,workingHeight){
 const d=parseDXF(text),scale=d.units===1?25.4:1,segs=d.segments.map(s=>({a:s.a.map(v=>v*scale),b:s.b.map(v=>v*scale),layer:s.layer}));
 // Outline files can carry centre lines or text on other layers: try all, then each layer alone.
 let loop=largestLoop(segs);
 for(const layer of new Set(segs.map(s=>s.layer))){const l=largestLoop(segs.filter(s=>s.layer===layer));if(l&&(!loop||area(l)>area(loop)))loop=l;}
 if(!loop||loop.length<4)throw Error('No closed punch outline found in this DXF.');
 const ys=loop.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys),span=hi-lo,width=y=>{const xs=loop.filter(p=>Math.abs(p[1]-y)<=span*.03).map(p=>p[0]);return xs.length?Math.max(...xs)-Math.min(...xs):Infinity;};
 let pts=loop;if(width(hi)<width(lo))pts=pts.map(([x,y])=>[x,-y]);   // drawn tip-up: turn it tip-down
 const y0=Math.min(...pts.map(p=>p[1])),tip=pts.filter(p=>p[1]<=y0+.05),x0=tip.reduce((a,p)=>a+p[0],0)/tip.length;
 pts=pts.map(([x,y])=>[x-x0,y-y0]);
 const H=workingHeight>0?Math.min(workingHeight,Math.max(...pts.map(p=>p[1]))):Math.max(...pts.map(p=>p[1]));
 pts=clipBelow(pts,H).map(p=>p.map(v=>Math.round(v*1000)/1000));
 const xs=pts.map(p=>p[0]);
 return {points:pts,height:H,drawnHeight:span,width:Math.max(...xs)-Math.min(...xs),offset:{front:-Math.min(...xs),back:Math.max(...xs)}};
}
