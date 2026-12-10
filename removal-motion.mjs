import * as THREE from './vendor/three.module.js';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// Explicit ram-open -> vertical lift -> withdrawal -> rotation -> return -> lower.
export function removalPose(a,b,qa,qb,liftA,liftB,reach,t,last=false){
 const upA=a.clone().add(new THREE.Vector3(0,liftA,0)),upB=b.clone().add(new THREE.Vector3(0,liftB,0)),outA=upA.clone().add(new THREE.Vector3(-reach,0,0)),outB=upB.clone().add(new THREE.Vector3(-reach,0,0));let position,quaternion=qa.clone(),phase;
 if(t<.2){position=a.clone().lerp(upA,smooth(t/.2));phase='Lift clear of die';}
 else if(t<.4){position=upA.clone().lerp(outA,smooth((t-.2)/.2));phase='Withdraw';}
 else if(last){position=outA;phase='Complete · part removed';}
 else if(t<.7){const u=smooth((t-.4)/.3);position=outA.clone().lerp(outB,u);quaternion.slerp(qb,u);phase='Rotate';}
 else if(t<.9){position=outB.clone().lerp(upB,smooth((t-.7)/.2));quaternion=qb.clone();phase='Position next bend';}
 else{position=upB.clone().lerp(b,smooth((t-.9)/.1));quaternion=qb.clone();phase='Lower onto die';}
 return {position,quaternion,phase};
}
export function removalClearance(minY,maxY,nose,stroke=300){const lift=Math.max(10,10-minY),needed=Math.max(80,maxY+lift+10-nose);return {lift,gap:Math.min(stroke,needed),limited:needed>stroke};}
