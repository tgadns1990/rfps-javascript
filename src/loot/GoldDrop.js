import * as THREE from 'three'

export class GoldDrop {
  constructor(scene) {
    this.mesh = new THREE.Mesh(new THREE.OctahedronGeometry(.15,0),new THREE.MeshStandardMaterial({color:0xe3b448,emissive:0x8a5510,emissiveIntensity:1.25,roughness:.32}))
    this.active=false; this.collected=false; this.age=0; scene.add(this.mesh); this.mesh.visible=false
  }
  activate(position,amount){this.amount=amount;this.age=0;this.active=true;this.collected=false;this.baseY=.36;this.mesh.position.set(position.x,this.baseY,position.z);this.mesh.scale.setScalar(1);this.mesh.visible=true}
  update(dt,player,radius,speed){
    if(!this.active)return false;this.age+=dt;this.mesh.rotation.y+=dt*3
    const dx=player.x-this.mesh.position.x,dz=player.z-this.mesh.position.z,distance=Math.hypot(dx,dz)
    if(distance<radius&&distance>.001){const step=Math.min(distance,(speed+(radius-distance)*1.2)*dt);this.mesh.position.x+=dx/distance*step;this.mesh.position.z+=dz/distance*step;this.mesh.position.y+=(player.y-.45-this.mesh.position.y)*Math.min(1,dt*4)}
    else this.mesh.position.y=this.baseY+Math.sin(this.age*3)*.08
    if(distance<.6&&!this.collected){this.collected=true;return true}return false
  }
  deactivate(){this.active=false;this.mesh.visible=false}
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose()}
}
