import { Boss } from './Boss.js'
import { HiveTyrant } from './HiveTyrant.js'
import { BOSS_DATA } from './BossData.js'

export class BossManager{
  constructor({scene,navigation,player,raycastTargets,callbacks={}}){this.scene=scene;this.navigation=navigation;this.player=player;this.targets=raycastTargets;this.callbacks=callbacks;this.boss=null;this.deathHandled=false}
  spawn(id='brute'){if(this.boss)return this.boss;const data=BOSS_DATA[id]||BOSS_DATA.brute;this.deathHandled=false;const BossClass=id==='brute'?Boss:HiveTyrant;this.boss=new BossClass(this.scene,this.navigation,this.player,data,{...this.callbacks,onDeath:(boss)=>this.handleDeath(boss)});this.targets.push(...this.boss.hitboxes);this.callbacks.onEncounter?.(this.boss);return this.boss}
  handleDeath(boss){if(this.deathHandled)return;this.deathHandled=true;boss.hitboxes.forEach(hitbox=>{const i=this.targets.indexOf(hitbox);if(i>=0)this.targets.splice(i,1)});this.callbacks.onDeath?.(boss)}
  update(dt){this.boss?.update(dt)}
  get active(){return Boolean(this.boss&&!this.boss.dead)}
  clear(){if(!this.boss)return;this.boss.hitboxes.forEach(hitbox=>{const i=this.targets.indexOf(hitbox);if(i>=0)this.targets.splice(i,1)});this.boss.dispose();this.boss=null}
  dispose(){this.clear()}
}
