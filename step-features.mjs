// Read sheet thickness, inside bend radius and (if the file names it) material from a formed STEP.
// mesh: occt-import-js mesh {attributes.position.array, index.array, brep_faces:[{first,last}]}.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>{const l=len(a)||1;return a.map(x=>x/l);};
function faceData(mesh){const p=mesh.attributes?.position?.array??mesh.positions,idx=mesh.index?.array??mesh.indices,faces=[];
 const P=i=>[p[i*3],p[i*3+1],p[i*3+2]];
 for(const f of mesh.brep_faces||[]){const tris=[];for(let i=f.first*3;i<=f.last*3;i+=3){const a=P(idx[i]),b=P(idx[i+1]),c=P(idx[i+2]),n=cross(sub(b,a),sub(c,a)),area=len(n)/2;if(area>1e-9)tris.push({a,b,c,n:unit(n),area});}
  if(!tris.length)continue;const area=tris.reduce((s,t)=>s+t.area,0);let spread=1;for(const t of tris)spread=Math.min(spread,dot(t.n,tris[0].n));faces.push({tris,area,planar:spread>.9999});}
 return faces;}
// Least-squares circle through 2D points (Kasa fit).
function circle(pts){const n=pts.length;let sx=0,sy=0,sxx=0,syy=0,sxy=0,sxz=0,syz=0,sz=0;for(const [x,y] of pts){const z=x*x+y*y;sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;sxz+=x*z;syz+=y*z;sz+=z;}
 const A=[[sxx,sxy,sx],[sxy,syy,sy],[sx,sy,n]],B=[sxz,syz,sz];const det=m=>m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
 const D=det(A);if(Math.abs(D)<1e-12)return null;const col=(k)=>A.map((r,i)=>r.map((v,j)=>j===k?B[i]:v));const a=det(col(0))/D,b=det(col(1))/D,c=det(col(2))/D;const cx=a/2,cy=b/2,r=Math.sqrt(c+cx*cx+cy*cy);
 const err=Math.max(...pts.map(([x,y])=>Math.abs(Math.hypot(x-cx,y-cy)-r)));return Number.isFinite(r)?{cx,cy,r,err}:null;}
function cylinder(face){const t0=face.tris[0].n;let far=face.tris[0];for(const t of face.tris)if(dot(t.n,t0)<dot(far.n,t0))far=t;const axis=unit(cross(t0,far.n));if(len(cross(t0,far.n))<1e-6)return null;
 const u=unit(Math.abs(axis[0])<.9?cross(axis,[1,0,0]):cross(axis,[0,1,0])),v=cross(axis,u),pts=[];for(const t of face.tris)for(const q of [t.a,t.b,t.c])pts.push([dot(q,u),dot(q,v)]);
 const c=circle(pts);if(!c||c.err>Math.max(.05,.03*c.r))return null;const sweep=Math.acos(Math.max(-1,Math.min(1,dot(t0,far.n))))*180/Math.PI;if(sweep<3)return null;
 const center=[0,1,2].map(k=>u[k]*c.cx+v[k]*c.cy);return {r:c.r,axis,center,sweep,area:face.area};}
function thicknessFromPlanes(faces){const planes=faces.filter(f=>f.planar&&f.area>10).map(f=>{const n=f.tris[0].n,pt=f.tris[0].a;return {n,d:dot(n,pt),area:f.area};}).sort((a,b)=>b.area-a.area);if(planes.length<2)return null;
 const base=planes[0],gaps=planes.slice(1).filter(p=>Math.abs(dot(p.n,base.n))>.9999&&Math.abs(p.area-base.area)<base.area*.02).map(p=>Math.abs(p.d*Math.sign(dot(p.n,base.n))-base.d)).filter(g=>g>.1&&g<10);return gaps.length?Math.min(...gaps):null;}
export function stepFeatures(mesh){const faces=faceData(mesh),cyl=faces.filter(f=>!f.planar).map(cylinder).filter(Boolean);
 let t=thicknessFromPlanes(faces);const inner=[];
 // An inner bend face has a coaxial outer face exactly one thickness larger.
 for(const a of cyl)for(const b of cyl){if(b.r<=a.r)continue;const dt=b.r-a.r;if(Math.abs(dot(a.axis,b.axis))<.999)continue;const off=sub(b.center,a.center),perp=len(cross(off,a.axis));if(perp>Math.max(.2,.05*a.r))continue;if(t&&Math.abs(dt-t)>Math.max(.03,.05*t))continue;if(!t)t=dt;inner.push({r:a.r,t:dt});break;}
 const radii=inner.map(x=>x.r).sort((x,y)=>x-y),uniq=[];for(const r of radii)if(!uniq.some(u=>Math.abs(u-r)<.02))uniq.push(r);
 const median=radii.length?radii[Math.floor(radii.length/2)]:null;
 return {thickness:t,insideRadius:median,radii:uniq.map(r=>+r.toFixed(3)),bendFaces:inner.length,curvedFaces:cyl.length,faceted:!cyl.length};}
// Material named in the STEP text (product names, descriptions, material properties) or the file name.
const MATERIALS=[['ss',/\b(stainless|inox|ss\s?30[1-9]|ss\s?316l?|aisi\s?30[1-9]|aisi\s?316l?|30[1-9]\s?ss|316l?|304l?|sst)\b/i],['galv18',/\b(galv\w*|galvan\w*|g90|g60|zinc[\s-]?coated|dx51d|sgcc)\b/i],['crs',/\b(crs|cold[\s-]?rolled|mild\s?steel|a1008|sae\s?10(08|10)|spcc|dc0[1-4])\b/i],['alu',/\b(alumin\w*|5052|6061|5754|al\s?mg)\b/i]];
export function stepMaterial(text,fileName=''){const lines=String(text).split(/;\s*\n?/).filter(l=>/^\s*(FILE_NAME|FILE_DESCRIPTION|#\d+\s*=\s*(PRODUCT\b|PRODUCT_DEFINITION\b|DESCRIPTIVE_REPRESENTATION_ITEM|MATERIAL_DESIGNATION|PROPERTY_DEFINITION|GENERAL_PROPERTY|CHARACTERIZED_OBJECT|DOCUMENT))/.test(l));
 const strings=[fileName,...lines.flatMap(l=>l.match(/'[^']*'/g)||[])].join(' | ');for(const [id,re] of MATERIALS){const m=strings.match(re);if(m)return {material:id,evidence:m[0]};}return null;}
// Fallback guess from the nominal gauges in the material presets (inches).
export function materialFromThickness(tMm){const inch=tMm/25.4,near=(x,y)=>Math.abs(x-y)<=.003;return near(inch,.048)?'galv18':near(inch,.1196)?'crs':near(inch,.125)?'ss':null;}
