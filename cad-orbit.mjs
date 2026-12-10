import {Vector3, Quaternion} from './vendor/three.module.js';
import {OrbitControls} from './vendor/OrbitControls.js';

// Keep OrbitControls' pointer capture, touch, pan and zoom, but rotate around
// screen axes so vertical dragging can pass over either pole without locking.
export class CADOrbitControls extends OrbitControls {
  _turn(axis, angle) {
    const offset=this.object.position.clone().sub(this.target);
    if(offset.lengthSq()<1e-16)return;
    const q=new Quaternion().setFromAxisAngle(axis.normalize(),-angle);
    offset.applyQuaternion(q);
    this.object.up.applyQuaternion(q).normalize();
    this.object.position.copy(this.target).add(offset);
  }
  _rotateLeft(angle) { this._turn(this.object.up.clone(),angle); }
  _rotateUp(angle) {
    const offset=this.object.position.clone().sub(this.target);
    this._turn(new Vector3().crossVectors(this.object.up,offset),angle);
  }
  update(deltaTime=null) {
    // Fit and view changes may replace camera.up. Rebuild the orbit basis on
    // every update; the vendor controls cache this basis at construction.
    const offset=this.object.position.clone().sub(this.target).normalize();
    const right=new Vector3().crossVectors(this.object.up,offset);
    if(right.lengthSq()>1e-16)this.object.up.crossVectors(offset,right).normalize();
    this._quat.setFromUnitVectors(this.object.up,new Vector3(0,1,0));
    this._quatInverse.copy(this._quat).invert();
    return super.update(deltaTime);
  }
}
