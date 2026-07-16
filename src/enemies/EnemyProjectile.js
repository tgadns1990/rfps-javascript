import * as THREE from 'three'

export class EnemyProjectile{
  constructor(scene){this.mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(.13,1),new THREE.MeshBasicMaterial({color:0x57e6df}));this.mesh.visible=false;scene.add(this.mesh);this.active=false;this.velocity=new THREE.Vector3();this.oldPosition=new THREE.Vector3();this.closest=new THREE.Vector3();this.ray=new THREE.Ray();this.hitPoint=new THREE.Vector3()}
  activate(position,direction,config){this.active=true;this.damage=config.damage;this.life=config.life;this.radius=.14;this.sourcePosition=position.clone();this.mesh.material.color.setHex(config.color);this.mesh.position.copy(position);this.velocity.copy(direction).normalize().multiplyScalar(config.speed);this.mesh.visible=true}
  update(dt,playerPosition,colliders,onPlayerHit){
    if(!this.active)return false;this.life-=dt;this.oldPosition.copy(this.mesh.position);const travel=this.velocity.length()*dt,direction=this.velocity.clone().normalize();this.ray.set(this.oldPosition,direction)
    // 이동 구간 전체를 Ray로 검사해 낮은 FPS에서도 벽을 통과하지 않습니다.
    const wallHit=colliders.some(box=>{const point=this.ray.intersectBox(box,this.hitPoint);return point&&point.distanceTo(this.oldPosition)<=travel})
    if(wallHit||this.life<=0)return true
    this.mesh.position.addScaledVector(this.velocity,dt);const segment=new THREE.Line3(this.oldPosition,this.mesh.position);segment.closestPointToPoint(playerPosition,true,this.closest)
    if(this.closest.distanceToSquared(playerPosition)<(.42+this.radius)**2){onPlayerHit?.(this.damage,this.sourcePosition);return true}
    this.mesh.rotation.x+=dt*8;this.mesh.rotation.y+=dt*11;return false
  }
  deactivate(){this.active=false;this.mesh.visible=false}
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose()}
}
