export function shouldFocusForming(playing,time,count,machine,phase){return playing&&time<count&&(!machine||phase==='Approach'||phase==='Bend');}
import {Box3,Vector3,Quaternion,MathUtils} from './vendor/three.module.js';
export function formingView(box,camera,machine=true){
 const target=box.getCenter(new Vector3()),up=new Vector3(0,machine?1:0,machine?0:1),direction=new Vector3(-1,machine?1:-1,1).normalize(),right=new Vector3().crossVectors(up,direction).normalize(),vertical=new Vector3().crossVectors(direction,right).normalize(),tan=Math.tan(MathUtils.degToRad(camera.fov/2));
 let distance=20;
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new Vector3(x,y,z).sub(target),depth=p.dot(direction);distance=Math.max(distance,depth+Math.abs(p.dot(vertical))/tan,depth+Math.abs(p.dot(right))/(tan*Math.max(.1,camera.aspect)));}
 distance*=1.12;
 return {target,up,position:target.clone().addScaledVector(direction,distance)};
}
export class FormingCamera{
 constructor(camera,controls){this.camera=camera;this.controls=controls;this.key=null;this.tween=null;controls?.addEventListener('start',()=>this.cancel());}
 cancel(){this.tween=null;}
 reset(){this.cancel();this.key=null;}
 focus(key,meshes,machine=true){
 if(!this.controls||this.key===key)return;const box=new Box3();for(const mesh of meshes){mesh.updateMatrixWorld(true);box.expandByObject(mesh);}if(box.isEmpty())return;
 this.key=key;const end=formingView(box,this.camera,machine);this.tween={start:performance.now(),position:this.camera.position.clone(),target:this.controls.target.clone(),up:this.camera.up.clone(),rotation:new Quaternion().setFromUnitVectors(this.camera.up.clone().normalize(),end.up),end};
 this.camera.far=Math.max(this.camera.far,end.position.distanceTo(end.target)*20);this.camera.updateProjectionMatrix();
 }
 update(now){const t=this.tween;if(!t)return;const u=Math.min(1,Math.max(0,(now-t.start)/700)),s=u*u*(3-2*u);this.camera.position.lerpVectors(t.position,t.end.position,s);this.controls.target.lerpVectors(t.target,t.end.target,s);this.camera.up.copy(t.up).applyQuaternion(new Quaternion().slerp(t.rotation,s)).normalize();if(u===1)this.tween=null;}
}
