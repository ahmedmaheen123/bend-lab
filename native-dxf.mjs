import {parseDXF} from './paired-core.mjs';
import {closedContours} from './contours.mjs';
// Normalize separate SOLIDWORKS cut/bend exports without relying on a user's layer map.
export function normalizeNativeDXF(cutText,bendText,units){
 const cut=parseDXF(cutText),bend=parseDXF(bendText);
 if(cut.unsupported.some(x=>!['ARC','CIRCLE'].includes(x))||bend.unsupported.length)throw Error('Native export contains unsupported curves or blocks. Export lines/arcs for cuts and straight bend centerlines.');
 const scaleFor=d=>units==='inch'?25.4:units==='mm'?1:d.units===1?25.4:d.units===4?1:null;
 const cs=scaleFor(cut),bs=scaleFor(bend);if(!cs||!bs)throw Error('Native DXF units are missing. Re-export using inches or millimeters.');
 const scaled=(ss,k)=>ss.map(s=>({a:s.a.map(v=>v*k),b:s.b.map(v=>v*k)}));
 const loops=closedContours(scaled(cut.segments,cs));if(!loops.length)throw Error('No closed flat outline found.');
 const inside=(p,l)=>{let yes=false;for(let i=0,j=l.length-1;i<l.length;j=i++){const a=l[i],b=l[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;};
 for(let i=1;i<loops.length;i++){if(loops[i].some(p=>!inside(p,loops[0])))throw Error('Expected one flat body with enclosed holes.');for(let j=1;j<i;j++)if(inside(loops[i][0],loops[j]))throw Error('Nested cut islands are not supported.');}
 const out=['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES'];
 const line=(a,b,layer)=>out.push('0','LINE','8',layer,'10',String(a[0]),'20',String(a[1]),'11',String(b[0]),'21',String(b[1]));
 loops.forEach((l,i)=>l.forEach((a,j)=>line(a,l[(j+1)%l.length],i?'IV_INTERIOR_PROFILES':'IV_OUTER_PROFILE')));
 for(const s of scaled(bend.segments,bs))line(s.a,s.b,'IV_BEND');
 out.push('0','ENDSEC','0','EOF','');return out.join('\n');
}
