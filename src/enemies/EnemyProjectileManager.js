import { EnemyProjectile } from './EnemyProjectile.js'
export class EnemyProjectileManager{
  constructor(scene,colliders,onPlayerHit){this.scene=scene;this.colliders=colliders;this.onPlayerHit=onPlayerHit;this.active=[];this.pool=[];this.maxActive=80}
  spawn(position,direction,config){if(!config||this.active.length>=this.maxActive)return false;const projectile=this.pool.pop()||new EnemyProjectile(this.scene);projectile.activate(position,direction,config);this.active.push(projectile);return true}
  update(dt,playerPosition){this.active.slice().forEach(projectile=>{if(projectile.update(dt,playerPosition,this.colliders,this.onPlayerHit))this.recycle(projectile)})}
  recycle(projectile){projectile.deactivate();const index=this.active.indexOf(projectile);if(index>=0)this.active.splice(index,1);this.pool.push(projectile)}
  clear(){this.active.slice().forEach(projectile=>this.recycle(projectile))}
  dispose(){[...this.active,...this.pool].forEach(projectile=>projectile.dispose());this.active=[];this.pool=[]}
}
