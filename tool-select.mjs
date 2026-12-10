// Rule-based punch/die ranking for one part. The final choice is made by running the full
// bend-order + collision study on the top candidates (multi-worker 'study' with autoTools).
import {punches,dies} from './tool-library.mjs';
// Air-bending rule of thumb: inside radius ~ factor x V-opening (mild steel ~V/6, stainless ~V/5).
// A punch tip larger than that natural radius sets the radius instead.
export const RADIUS_FACTOR={crs:.16,galv18:.16,ss:.2};
export const predictedRadius=(V,material,punchR)=>Math.max(punchR,(RADIUS_FACTOR[material]??.16)*V);
const KN_PER_T=9.80665;

/** part: {thickness mm, material, tensile MPa, targetRadius mm|null, maxAngle deg, shortestFlange mm, longestBend mm}
 *  limits: {capacityKN, stack: upper+lower holder mm, q mm}; owned: Set of codes */
export function rankTools(part,limits,owned=new Set()){
 const t=part.thickness,target=part.targetRadius>0?part.targetRadius:t,useOwned=owned.size>0,rejected={};
 const reject=why=>{rejected[why]=(rejected[why]||0)+1;};
 const out=[];
 for(const d of dies){
  const vt=d.V/t;if(vt<4.5||vt>14){reject('V-opening outside 4.5–14 × thickness');continue;}
  if(part.shortestFlange>0&&part.shortestFlange<.7*d.V){reject('shortest flange too short for the V-opening (needs ≥ 0.7 V)');continue;}
  const lineKN=1.42*part.tensile*t*t/d.V,totalKN=lineKN*part.longestBend/1000;
  if(totalKN>limits.capacityKN){reject('force over the 100-ton limit');continue;}
  for(const p of punches){
   if(part.maxAngle>180-Math.max(p.angle,d.angle)){reject('tool angle too blunt for the bend angle');continue;}
   const limit=Math.min(p.load,d.load)*KN_PER_T;if(lineKN>limit){reject('line load over the punch/die rating');continue;}
   const opening=limits.q-limits.stack-p.H-d.H;if(opening<60){reject('tool stack leaves under 60 mm opening');continue;}
   const radius=predictedRadius(d.V,part.material,p.R),radiusError=Math.abs(radius-target);
   const ownP=owned.has(p.code),ownD=owned.has(d.code);
   // Owned tools are preferred unless another tool matches the radius much better: 0.35 t penalty per tool not owned.
   const score=radiusError+(useOwned?(!ownP)*.35*t+(!ownD)*.35*t:0)+.02*t*(lineKN/limit)+.0001*(p.H+d.H);
   out.push({punch:p.code,die:d.code,V:d.V,radius,radiusError,target,lineKN,lineUtil:lineKN/limit,totalKN,opening,ownedPunch:ownP,ownedDie:ownD,score});
  }
 }
 out.sort((a,b)=>a.score-b.score);
 return {candidates:out,rejected,target};
}
// Shortlist for the collision study: the best pair, then the same die with taller punches
// (taller punches clear formed flanges and box walls), then the next-best die.
export function studyShortlist(ranked,count=4){const pick=[],key=c=>c.punch+'|'+c.die,has=c=>pick.some(p=>key(p)===key(c));if(!ranked.length)return pick;
 const dieOrder=[...new Set(ranked.map(c=>c.die))],H=code=>punchH.get(code)??0;
 const first=ranked[0];pick.push(first);
 const sameDie=ranked.filter(c=>c.die===first.die);
 for(const h of [200,163,120]){if(pick.length>=count-1)break;const c=sameDie.find(c=>H(c.punch)===h&&H(c.punch)!==H(first.punch)&&!has(c));if(c)pick.push(c);}
 for(const d of dieOrder.slice(1)){if(pick.length>=count)break;const c=ranked.find(c=>c.die===d&&!has(c));if(c)pick.push(c);}
 for(const c of ranked){if(pick.length>=count)break;if(!has(c))pick.push(c);}
 return pick;}
const punchH=new Map(punches.map(p=>[p.code,p.H]));
